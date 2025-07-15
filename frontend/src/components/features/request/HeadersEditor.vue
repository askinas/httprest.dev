<template>
  <div class="headers-editor">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-medium">Headers</h3>
      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          @click="showPresets = !showPresets"
          :class="{ 'bg-accent': showPresets }"
        >
          Presets
        </Button>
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
          @click="addHeader"
          :disabled="bulkEditMode"
        >
          Add Header
        </Button>
      </div>
    </div>

    <!-- Header Presets -->
    <div v-if="showPresets" class="presets-container mb-4">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
        <Button
          v-for="preset in headerPresets"
          :key="preset.name"
          variant="outline"
          size="sm"
          @click="addPresetHeader(preset)"
          class="justify-start text-left"
        >
          <div class="flex flex-col items-start">
            <span class="font-medium">{{ preset.name }}</span>
            <span class="text-xs text-muted-foreground">{{ preset.description }}</span>
          </div>
        </Button>
      </div>
    </div>

    <!-- Bulk Edit Mode -->
    <div v-if="bulkEditMode" class="bulk-edit-container">
      <div class="mb-2">
        <label class="block text-sm font-medium mb-1">
          Headers (one per line, format: Header-Name: value)
        </label>
        <Textarea
          v-model="bulkEditText"
          rows="10"
          placeholder="Content-Type: application/json&#10;Authorization: Bearer {{token}}&#10;X-API-Key: {{apiKey}}"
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

    <!-- Individual Header Edit Mode -->
    <div v-else class="header-list">
      <div 
        v-for="(header, index) in headers" 
        :key="header.id"
        class="header-row group"
        :class="{ 'opacity-50': !header.enabled }"
      >
        <div class="flex items-center gap-2 mb-2">
          <!-- Enable/Disable Toggle -->
          <input
            type="checkbox"
            v-model="header.enabled"
            @change="updateHeader(index, 'enabled', header.enabled)"
            class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />

          <!-- Header Name Input -->
          <div class="flex-1">
            <Input
              v-model="header.key"
              placeholder="Header name"
              @input="updateHeader(index, 'key', header.key)"
              @blur="validateHeader(index)"
              :disabled="!header.enabled"
              :class="{ 'border-red-500': header.keyError }"
              list="header-suggestions"
            />
            <datalist id="header-suggestions">
              <option v-for="suggestion in headerSuggestions" :key="suggestion" :value="suggestion">
                {{ suggestion }}
              </option>
            </datalist>
            <div v-if="header.keyError" class="text-red-500 text-xs mt-1">
              {{ header.keyError }}
            </div>
          </div>

          <!-- Header Value Input -->
          <div class="flex-1">
            <Input
              v-model="header.value"
              placeholder="Header value"
              @input="updateHeader(index, 'value', header.value)"
              :disabled="!header.enabled"
              :list="getValueSuggestions(header.key)"
            />
            <datalist v-if="getValueSuggestions(header.key)" :id="getValueSuggestions(header.key)">
              <option v-for="suggestion in getValueSuggestionsArray(header.key)" :key="suggestion" :value="suggestion">
                {{ suggestion }}
              </option>
            </datalist>
            
            <!-- Variable substitution preview -->
            <div 
              v-if="header.enabled && header.value && hasVariables(header.value) && getProcessedValue(header.value) !== header.value"
              class="text-xs text-muted-foreground mt-1 font-mono"
            >
              Preview: {{ getProcessedValue(header.value) }}
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              @click="duplicateHeader(index)"
              title="Duplicate header"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              @click="removeHeader(index)"
              title="Remove header"
              class="text-red-500 hover:text-red-700"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </Button>
          </div>
        </div>
      </div>

      <!-- Add Header Button -->
      <div v-if="headers.length === 0" class="text-center py-8 text-muted-foreground">
        <p class="mb-4">No headers added yet</p>
        <Button variant="outline" @click="addHeader">
          Add First Header
        </Button>
      </div>
    </div>

    <!-- Header Summary -->
    <div class="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <span>
        {{ enabledHeadersCount }} of {{ headers.length }} headers enabled
      </span>
      <div class="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          @click="enableAllHeaders"
          :disabled="enabledHeadersCount === headers.length"
        >
          Enable All
        </Button>
        <Button
          variant="ghost"
          size="sm"
          @click="disableAllHeaders"
          :disabled="enabledHeadersCount === 0"
        >
          Disable All
        </Button>
        <Button
          variant="ghost"
          size="sm"
          @click="clearAllHeaders"
          :disabled="headers.length === 0"
          class="text-red-500 hover:text-red-700"
        >
          Clear All
        </Button>
      </div>
    </div>

    <!-- Header Validation Warnings -->
    <div v-if="headerWarnings.length > 0" class="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
      <div class="flex items-center gap-2 mb-2">
        <svg class="h-4 w-4 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.728-.833-2.498 0L4.316 18.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        <span class="text-yellow-800 font-medium">Header Warnings</span>
      </div>
      <ul class="text-yellow-700 text-sm space-y-1">
        <li v-for="warning in headerWarnings" :key="warning">
          {{ warning }}
        </li>
      </ul>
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

// Header interface
interface RequestHeader {
  id: string
  key: string
  value: string
  enabled: boolean
  keyError?: string
}

interface HeaderPreset {
  name: string
  key: string
  value: string
  description: string
}

// Component state
const headers = ref<RequestHeader[]>([])
const bulkEditMode = ref(false)
const bulkEditText = ref('')
const showPresets = ref(false)
const nextId = ref(1)

// Header presets
const headerPresets: HeaderPreset[] = [
  {
    name: 'Content-Type: JSON',
    key: 'Content-Type',
    value: 'application/json',
    description: 'For JSON request bodies'
  },
  {
    name: 'Content-Type: Form',
    key: 'Content-Type',
    value: 'application/x-www-form-urlencoded',
    description: 'For form data'
  },
  {
    name: 'Content-Type: Multipart',
    key: 'Content-Type',
    value: 'multipart/form-data',
    description: 'For file uploads'
  },
  {
    name: 'Authorization: Bearer',
    key: 'Authorization',
    value: 'Bearer {{token}}',
    description: 'Bearer token authentication'
  },
  {
    name: 'Authorization: Basic',
    key: 'Authorization',
    value: 'Basic {{credentials}}',
    description: 'Basic authentication'
  },
  {
    name: 'API Key',
    key: 'X-API-Key',
    value: '{{apiKey}}',
    description: 'API key authentication'
  },
  {
    name: 'Accept: JSON',
    key: 'Accept',
    value: 'application/json',
    description: 'Accept JSON responses'
  },
  {
    name: 'User-Agent',
    key: 'User-Agent',
    value: 'HTTPRest/1.0',
    description: 'Custom user agent'
  }
]

// Header suggestions
const headerSuggestions = [
  'Accept',
  'Accept-Encoding',
  'Accept-Language',
  'Authorization',
  'Cache-Control',
  'Connection',
  'Content-Length',
  'Content-Type',
  'Cookie',
  'Host',
  'If-Modified-Since',
  'If-None-Match',
  'Origin',
  'Referer',
  'User-Agent',
  'X-API-Key',
  'X-Forwarded-For',
  'X-Requested-With'
]

// Computed properties
const enabledHeadersCount = computed(() => {
  return headers.value.filter(h => h.enabled).length
})

const enabledHeaders = computed(() => {
  return headers.value.filter(h => h.enabled && h.key.trim() !== '')
})

const headerWarnings = computed(() => {
  const warnings: string[] = []
  
  // Check for duplicate headers
  const headerKeys = new Set<string>()
  enabledHeaders.value.forEach(header => {
    const key = header.key.toLowerCase()
    if (headerKeys.has(key)) {
      warnings.push(`Duplicate header: ${header.key}`)
    } else {
      headerKeys.add(key)
    }
  })
  
  // Check for potentially problematic headers
  enabledHeaders.value.forEach(header => {
    const key = header.key.toLowerCase()
    if (key === 'host' || key === 'content-length') {
      warnings.push(`Header "${header.key}" may be overridden by the browser`)
    }
  })
  
  return warnings
})

// Methods
const addHeader = () => {
  headers.value.push({
    id: `header-${nextId.value++}`,
    key: '',
    value: '',
    enabled: true
  })
}

const removeHeader = (index: number) => {
  headers.value.splice(index, 1)
  syncWithStore()
}

const duplicateHeader = (index: number) => {
  const header = headers.value[index]
  const newHeader = {
    id: `header-${nextId.value++}`,
    key: header.key,
    value: header.value,
    enabled: header.enabled
  }
  headers.value.splice(index + 1, 0, newHeader)
  syncWithStore()
}

const updateHeader = (index: number, field: keyof RequestHeader, value: any) => {
  if (headers.value[index]) {
    headers.value[index][field] = value
    
    // Clear key error when user starts typing
    if (field === 'key' && headers.value[index].keyError) {
      headers.value[index].keyError = undefined
    }
    
    syncWithStore()
  }
}

const validateHeader = (index: number) => {
  const header = headers.value[index]
  if (!header) return
  
  // Check for duplicate keys
  const duplicateIndex = headers.value.findIndex((h, i) => 
    i !== index && h.key.toLowerCase() === header.key.toLowerCase() && h.enabled && header.enabled
  )
  
  if (duplicateIndex !== -1) {
    header.keyError = 'Duplicate header name'
  } else {
    header.keyError = undefined
  }
}

const addPresetHeader = (preset: HeaderPreset) => {
  // Check if header already exists
  const existingIndex = headers.value.findIndex(h => 
    h.key.toLowerCase() === preset.key.toLowerCase() && h.enabled
  )
  
  if (existingIndex !== -1) {
    // Update existing header
    headers.value[existingIndex].value = preset.value
    uiStore.showInfo('Header Updated', `Updated existing ${preset.key} header`)
  } else {
    // Add new header
    headers.value.push({
      id: `header-${nextId.value++}`,
      key: preset.key,
      value: preset.value,
      enabled: true
    })
    uiStore.showSuccess('Header Added', `Added ${preset.key} header`)
  }
  
  syncWithStore()
  showPresets.value = false
}

const syncWithStore = () => {
  const requestHeaders: Record<string, string> = {}
  
  enabledHeaders.value.forEach(header => {
    if (header.key.trim() !== '') {
      requestHeaders[header.key] = header.value
    }
  })
  
  requestStore.setHeaders(requestHeaders)
}

const toggleBulkEdit = () => {
  if (bulkEditMode.value) {
    bulkEditMode.value = false
  } else {
    // Convert current headers to bulk edit format
    bulkEditText.value = headers.value
      .filter(h => h.enabled && h.key.trim() !== '')
      .map(h => `${h.key}: ${h.value}`)
      .join('\n')
    bulkEditMode.value = true
  }
}

const parseBulkEdit = () => {
  // Real-time parsing feedback (optional)
}

const applyBulkEdit = () => {
  try {
    const newHeaders: RequestHeader[] = []
    const lines = bulkEditText.value.split('\n')
    
    lines.forEach(line => {
      const trimmed = line.trim()
      if (trimmed) {
        const colonIndex = trimmed.indexOf(':')
        if (colonIndex > 0) {
          const key = trimmed.substring(0, colonIndex).trim()
          const value = trimmed.substring(colonIndex + 1).trim()
          
          if (key) {
            newHeaders.push({
              id: `header-${nextId.value++}`,
              key,
              value,
              enabled: true
            })
          }
        }
      }
    })
    
    headers.value = newHeaders
    bulkEditMode.value = false
    bulkEditText.value = ''
    syncWithStore()
    
    uiStore.showSuccess('Headers Updated', 'Bulk edit applied successfully')
  } catch (error) {
    uiStore.showError('Parse Error', 'Failed to parse bulk edit content')
  }
}

const cancelBulkEdit = () => {
  bulkEditMode.value = false
  bulkEditText.value = ''
}

const enableAllHeaders = () => {
  headers.value.forEach(header => {
    header.enabled = true
  })
  syncWithStore()
}

const disableAllHeaders = () => {
  headers.value.forEach(header => {
    header.enabled = false
  })
  syncWithStore()
}

const clearAllHeaders = () => {
  headers.value = []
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

const getValueSuggestions = (headerKey: string) => {
  const key = headerKey.toLowerCase()
  if (key === 'content-type') return 'content-type-suggestions'
  if (key === 'accept') return 'accept-suggestions'
  if (key === 'cache-control') return 'cache-control-suggestions'
  return undefined
}

const getValueSuggestionsArray = (headerKey: string) => {
  const key = headerKey.toLowerCase()
  
  if (key === 'content-type') {
    return [
      'application/json',
      'application/xml',
      'application/x-www-form-urlencoded',
      'multipart/form-data',
      'text/plain',
      'text/html'
    ]
  }
  
  if (key === 'accept') {
    return [
      'application/json',
      'application/xml',
      'text/html',
      'text/plain',
      '*/*'
    ]
  }
  
  if (key === 'cache-control') {
    return [
      'no-cache',
      'no-store',
      'max-age=0',
      'must-revalidate',
      'public',
      'private'
    ]
  }
  
  return []
}

// Load headers from store on mount
const loadHeadersFromStore = () => {
  const storeHeaders = requestStore.currentRequest.headers
  const loadedHeaders: RequestHeader[] = []
  
  Object.entries(storeHeaders).forEach(([key, value]) => {
    loadedHeaders.push({
      id: `header-${nextId.value++}`,
      key,
      value,
      enabled: true
    })
  })
  
  headers.value = loadedHeaders
}

// Watch for changes from store
watch(() => requestStore.currentRequest.headers, (newHeaders) => {
  // Only update if the change didn't come from this component
  const currentHeaders = headers.value
    .filter(h => h.enabled && h.key.trim() !== '')
    .reduce((acc, h) => {
      acc[h.key] = h.value
      return acc
    }, {} as Record<string, string>)
  
  const headersEqual = Object.keys(newHeaders).length === Object.keys(currentHeaders).length &&
    Object.entries(newHeaders).every(([key, value]) => currentHeaders[key] === value)
  
  if (!headersEqual) {
    loadHeadersFromStore()
  }
}, { deep: true })

// Initialize
onMounted(() => {
  loadHeadersFromStore()
  
  // Add a header if none exist
  if (headers.value.length === 0) {
    addHeader()
  }
})
</script>

<style scoped>
.header-row {
  @apply border-b border-gray-100 last:border-b-0 pb-2;
}

.bulk-edit-container {
  @apply border rounded-md p-4 bg-muted/50;
}

.presets-container {
  @apply border rounded-md p-4 bg-muted/50;
}

.headers-editor {
  @apply space-y-2;
}
</style>