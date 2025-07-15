<template>
  <div class="request-body">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-medium">Request Body</h3>
      <div class="flex items-center gap-2">
        <span v-if="bodySize > 0" class="text-xs text-muted-foreground">
          Size: {{ formatSize(bodySize) }}
        </span>
        <Button
          v-if="bodyType === 'raw' && rawBodyType === 'json'"
          variant="outline"
          size="sm"
          @click="formatJson"
          :disabled="!currentBody"
        >
          Format JSON
        </Button>
        <Button
          v-if="bodyType === 'raw'"
          variant="outline"
          size="sm"
          @click="clearBody"
          :disabled="!currentBody"
        >
          Clear
        </Button>
      </div>
    </div>

    <!-- Body Type Selector -->
    <div class="mb-4">
      <Select v-model="bodyType" @update:model-value="onBodyTypeChange">
        <option value="none">None</option>
        <option value="form-data">Form Data</option>
        <option value="x-www-form-urlencoded">URL-encoded</option>
        <option value="raw">Raw</option>
      </Select>
    </div>

    <!-- No Body -->
    <div v-if="bodyType === 'none'" class="text-center py-8 text-muted-foreground">
      <p>No body content will be sent with this request.</p>
    </div>

    <!-- Form Data -->
    <div v-else-if="bodyType === 'form-data'" class="form-data-editor">
      <div class="flex items-center justify-between mb-4">
        <span class="text-sm font-medium">Form Data Fields</span>
        <Button variant="outline" size="sm" @click="addFormField">
          Add Field
        </Button>
      </div>

      <div class="space-y-2">
        <div 
          v-for="(field, index) in formData" 
          :key="field.id"
          class="form-field group"
        >
          <div class="flex items-center gap-2">
            <input
              type="checkbox"
              v-model="field.enabled"
              @change="updateFormData"
              class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />

            <div class="flex-1">
              <Input
                v-model="field.key"
                placeholder="Field name"
                @input="updateFormData"
                :disabled="!field.enabled"
              />
            </div>

            <div class="flex-1">
              <Select v-model="field.type" @update:model-value="updateFormData">
                <option value="text">Text</option>
                <option value="file">File</option>
              </Select>
            </div>

            <div class="flex-1">
              <Input
                v-if="field.type === 'text'"
                v-model="field.value"
                placeholder="Field value"
                @input="updateFormData"
                :disabled="!field.enabled"
              />
              <input
                v-else
                type="file"
                @change="handleFileSelect($event, index)"
                :disabled="!field.enabled"
                class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              
              <!-- Variable substitution preview for form data -->
              <div
                v-if="field.type === 'text' && field.enabled && field.value && hasVariables(field.value) && getProcessedValue(field.value) !== field.value"
                class="text-xs text-muted-foreground mt-1 font-mono"
              >
                Preview: {{ getProcessedValue(field.value) }}
              </div>
            </div>

            <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="sm"
                @click="removeFormField(index)"
                class="text-red-500 hover:text-red-700"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="formData.length === 0" class="text-center py-8 text-muted-foreground">
        <p class="mb-4">No form fields added yet</p>
        <Button variant="outline" @click="addFormField">
          Add First Field
        </Button>
      </div>
    </div>

    <!-- URL-encoded Form -->
    <div v-else-if="bodyType === 'x-www-form-urlencoded'" class="url-encoded-editor">
      <div class="flex items-center justify-between mb-4">
        <span class="text-sm font-medium">URL-encoded Form Fields</span>
        <Button variant="outline" size="sm" @click="addUrlEncodedField">
          Add Field
        </Button>
      </div>

      <div class="space-y-2">
        <div 
          v-for="(field, index) in urlEncodedData" 
          :key="field.id"
          class="url-encoded-field group"
        >
          <div class="flex items-center gap-2">
            <input
              type="checkbox"
              v-model="field.enabled"
              @change="updateUrlEncodedData"
              class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />

            <div class="flex-1">
              <Input
                v-model="field.key"
                placeholder="Field name"
                @input="updateUrlEncodedData"
                :disabled="!field.enabled"
              />
            </div>

            <div class="flex-1">
              <Input
                v-model="field.value"
                placeholder="Field value"
                @input="updateUrlEncodedData"
                :disabled="!field.enabled"
              />
              
              <!-- Variable substitution preview for URL-encoded data -->
              <div
                v-if="field.enabled && field.value && hasVariables(field.value) && getProcessedValue(field.value) !== field.value"
                class="text-xs text-muted-foreground mt-1 font-mono"
              >
                Preview: {{ getProcessedValue(field.value) }}
              </div>
            </div>

            <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                variant="ghost"
                size="sm"
                @click="removeUrlEncodedField(index)"
                class="text-red-500 hover:text-red-700"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="urlEncodedData.length === 0" class="text-center py-8 text-muted-foreground">
        <p class="mb-4">No form fields added yet</p>
        <Button variant="outline" @click="addUrlEncodedField">
          Add First Field
        </Button>
      </div>
    </div>

    <!-- Raw Body -->
    <div v-else-if="bodyType === 'raw'" class="raw-body-editor">
      <div class="flex items-center gap-2 mb-4">
        <span class="text-sm font-medium">Raw Body</span>
        <Select v-model="rawBodyType" @update:model-value="onRawBodyTypeChange">
          <option value="text">Text</option>
          <option value="json">JSON</option>
          <option value="xml">XML</option>
          <option value="html">HTML</option>
          <option value="javascript">JavaScript</option>
        </Select>
      </div>

      <div class="relative">
        <Textarea
          v-model="currentBody"
          :rows="12"
          :placeholder="getRawBodyPlaceholder()"
          @input="onRawBodyChange"
          class="font-mono text-sm"
          :class="{ 'border-red-500': jsonValidationError }"
        />
        
        <!-- Line numbers (if enabled) -->
        <div v-if="showLineNumbers" class="absolute left-0 top-0 bottom-0 w-12 bg-gray-50 border-r border-gray-200 text-xs text-gray-500 font-mono pointer-events-none">
          <div v-for="n in lineCount" :key="n" class="px-2 py-1 text-right">
            {{ n }}
          </div>
        </div>
      </div>

      <!-- JSON Validation Error -->
      <div v-if="jsonValidationError" class="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
        <div class="flex items-center gap-2">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span class="font-medium">JSON Validation Error:</span>
        </div>
        <p class="mt-1">{{ jsonValidationError }}</p>
      </div>

      <!-- Variable substitution preview -->
      <div 
        v-if="currentBody && hasVariables(currentBody) && getProcessedBody() !== currentBody"
        class="mt-2 p-2 bg-muted rounded text-sm"
      >
        <div class="flex items-center gap-2 mb-2">
          <span class="font-medium">Variable Preview:</span>
          <Button
            variant="ghost"
            size="sm"
            @click="showVariablePreview = !showVariablePreview"
          >
            {{ showVariablePreview ? 'Hide' : 'Show' }}
          </Button>
        </div>
        <div v-if="showVariablePreview" class="font-mono text-xs bg-background p-2 rounded border max-h-32 overflow-y-auto">
          {{ getProcessedBody() }}
        </div>
      </div>
    </div>

    <!-- Body Summary -->
    <div v-if="bodyType !== 'none'" class="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <div class="flex items-center gap-4">
        <span>Body Type: {{ getBodyTypeLabel() }}</span>
        <span v-if="bodySize > 0">Size: {{ formatSize(bodySize) }}</span>
      </div>
      <div class="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          @click="showLineNumbers = !showLineNumbers"
          v-if="bodyType === 'raw'"
        >
          {{ showLineNumbers ? 'Hide' : 'Show' }} Line Numbers
        </Button>
        <Button
          variant="ghost"
          size="sm"
          @click="copyBody"
          :disabled="!currentBody"
        >
          Copy Body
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
import Select from '@/components/ui/Select.vue'
import Textarea from '@/components/ui/Textarea.vue'

// Store instances
const requestStore = useRequestStore()
const dataStore = useDataStore()
const uiStore = useUIStore()

// Body type definitions
type BodyType = 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw'
type RawBodyType = 'text' | 'json' | 'xml' | 'html' | 'javascript'

interface FormField {
  id: string
  key: string
  value: string
  type: 'text' | 'file'
  file?: File
  enabled: boolean
}

interface UrlEncodedField {
  id: string
  key: string
  value: string
  enabled: boolean
}

// Component state
const bodyType = ref<BodyType>('none')
const rawBodyType = ref<RawBodyType>('json')
const currentBody = ref('')
const formData = ref<FormField[]>([])
const urlEncodedData = ref<UrlEncodedField[]>([])
const showLineNumbers = ref(false)
const showVariablePreview = ref(false)
const jsonValidationError = ref('')
const nextId = ref(1)

// Computed properties
const bodySize = computed(() => {
  if (bodyType.value === 'none') return 0
  if (bodyType.value === 'raw') return new Blob([currentBody.value]).size
  
  if (bodyType.value === 'form-data') {
    return formData.value
      .filter(f => f.enabled)
      .reduce((size, field) => {
        if (field.type === 'file' && field.file) {
          return size + field.file.size
        }
        return size + new Blob([field.value]).size
      }, 0)
  }
  
  if (bodyType.value === 'x-www-form-urlencoded') {
    const encoded = urlEncodedData.value
      .filter(f => f.enabled && f.key.trim() !== '')
      .map(f => `${encodeURIComponent(f.key)}=${encodeURIComponent(f.value)}`)
      .join('&')
    return new Blob([encoded]).size
  }
  
  return 0
})

const lineCount = computed(() => {
  if (bodyType.value !== 'raw') return 0
  return Math.max(1, currentBody.value.split('\n').length)
})

// Methods
const onBodyTypeChange = (newType: BodyType) => {
  bodyType.value = newType
  syncBodyWithStore()
  
  // Set appropriate content-type header
  if (newType === 'form-data') {
    requestStore.setHeader('Content-Type', 'multipart/form-data')
  } else if (newType === 'x-www-form-urlencoded') {
    requestStore.setHeader('Content-Type', 'application/x-www-form-urlencoded')
  } else if (newType === 'raw' && rawBodyType.value === 'json') {
    requestStore.setHeader('Content-Type', 'application/json')
  } else if (newType === 'none') {
    requestStore.removeHeader('Content-Type')
  }
}

const onRawBodyTypeChange = (newType: RawBodyType) => {
  rawBodyType.value = newType
  
  // Update content-type header
  const contentTypes = {
    text: 'text/plain',
    json: 'application/json',
    xml: 'application/xml',
    html: 'text/html',
    javascript: 'application/javascript'
  }
  
  requestStore.setHeader('Content-Type', contentTypes[newType])
  
  // Clear JSON validation error when switching away from JSON
  if (newType !== 'json') {
    jsonValidationError.value = ''
  }
}

const onRawBodyChange = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  currentBody.value = target.value
  
  // Validate JSON if raw body type is JSON
  if (rawBodyType.value === 'json' && currentBody.value.trim()) {
    try {
      JSON.parse(currentBody.value)
      jsonValidationError.value = ''
    } catch (error) {
      jsonValidationError.value = (error as Error).message
    }
  }
  
  syncBodyWithStore()
}

const formatJson = () => {
  if (rawBodyType.value !== 'json' || !currentBody.value.trim()) return
  
  try {
    const parsed = JSON.parse(currentBody.value)
    currentBody.value = JSON.stringify(parsed, null, 2)
    jsonValidationError.value = ''
    syncBodyWithStore()
    uiStore.showSuccess('JSON Formatted', 'JSON has been formatted successfully')
  } catch (error) {
    uiStore.showError('Format Error', 'Invalid JSON: ' + (error as Error).message)
  }
}

const clearBody = () => {
  currentBody.value = ''
  jsonValidationError.value = ''
  syncBodyWithStore()
}

const addFormField = () => {
  formData.value.push({
    id: `field-${nextId.value++}`,
    key: '',
    value: '',
    type: 'text',
    enabled: true
  })
}

const removeFormField = (index: number) => {
  formData.value.splice(index, 1)
  updateFormData()
}

const handleFileSelect = (event: Event, index: number) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  
  if (file && formData.value[index]) {
    formData.value[index].file = file
    formData.value[index].value = file.name
    updateFormData()
  }
}

const updateFormData = () => {
  // Form data will be handled by the actual request sending
  // For now, just mark the body as modified
  if (bodyType.value === 'form-data') {
    requestStore.setBody('__FORM_DATA__') // Placeholder
  }
}

const addUrlEncodedField = () => {
  urlEncodedData.value.push({
    id: `field-${nextId.value++}`,
    key: '',
    value: '',
    enabled: true
  })
}

const removeUrlEncodedField = (index: number) => {
  urlEncodedData.value.splice(index, 1)
  updateUrlEncodedData()
}

const updateUrlEncodedData = () => {
  const encoded = urlEncodedData.value
    .filter(f => f.enabled && f.key.trim() !== '')
    .map(f => `${encodeURIComponent(f.key)}=${encodeURIComponent(f.value)}`)
    .join('&')
  
  requestStore.setBody(encoded)
}

const syncBodyWithStore = () => {
  if (bodyType.value === 'none') {
    requestStore.setBody(undefined)
  } else if (bodyType.value === 'raw') {
    requestStore.setBody(currentBody.value)
  } else if (bodyType.value === 'x-www-form-urlencoded') {
    updateUrlEncodedData()
  } else if (bodyType.value === 'form-data') {
    updateFormData()
  }
}

const hasVariables = (body: string) => {
  return /\{\{[^}]+\}\}/.test(body)
}

const getProcessedBody = () => {
  if (bodyType.value !== 'raw') return currentBody.value
  
  const activeEnv = dataStore.activeEnvironment
  if (!activeEnv) return currentBody.value
  
  return currentBody.value.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    return activeEnv.variables[trimmedKey] || match
  })
}

const getProcessedValue = (value: string) => {
  const activeEnv = dataStore.activeEnvironment
  if (!activeEnv) return value
  
  return value.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    return activeEnv.variables[trimmedKey] || match
  })
}

const getRawBodyPlaceholder = () => {
  const placeholders = {
    text: 'Enter your text content here...',
    json: '{\n  "key": "value",\n  "number": 123,\n  "boolean": true\n}',
    xml: '<?xml version="1.0" encoding="UTF-8"?>\n<root>\n  <element>value</element>\n</root>',
    html: '<!DOCTYPE html>\n<html>\n<head>\n  <title>Document</title>\n</head>\n<body>\n  <p>Content</p>\n</body>\n</html>',
    javascript: 'console.log("Hello, World!");'
  }
  
  return placeholders[rawBodyType.value]
}

const getBodyTypeLabel = () => {
  const labels = {
    'none': 'None',
    'form-data': 'Form Data',
    'x-www-form-urlencoded': 'URL-encoded',
    'raw': `Raw (${rawBodyType.value.toUpperCase()})`
  }
  
  return labels[bodyType.value]
}

const formatSize = (bytes: number) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const copyBody = async () => {
  let bodyToCopy = ''
  
  if (bodyType.value === 'raw') {
    bodyToCopy = currentBody.value
  } else if (bodyType.value === 'x-www-form-urlencoded') {
    bodyToCopy = urlEncodedData.value
      .filter(f => f.enabled && f.key.trim() !== '')
      .map(f => `${f.key}=${f.value}`)
      .join('&')
  } else if (bodyType.value === 'form-data') {
    bodyToCopy = formData.value
      .filter(f => f.enabled && f.key.trim() !== '')
      .map(f => `${f.key}: ${f.value}`)
      .join('\n')
  }
  
  try {
    await navigator.clipboard.writeText(bodyToCopy)
    uiStore.showSuccess('Copied', 'Body content copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy body content')
  }
}

// Load body from store on mount
const loadBodyFromStore = () => {
  const storeBody = requestStore.currentRequest.body
  
  if (!storeBody) {
    bodyType.value = 'none'
  } else if (storeBody === '__FORM_DATA__') {
    bodyType.value = 'form-data'
  } else if (storeBody.includes('=') && !storeBody.includes('\n')) {
    // Likely URL-encoded
    bodyType.value = 'x-www-form-urlencoded'
    const pairs = storeBody.split('&')
    urlEncodedData.value = pairs.map(pair => {
      const [key, value] = pair.split('=')
      return {
        id: `field-${nextId.value++}`,
        key: decodeURIComponent(key || ''),
        value: decodeURIComponent(value || ''),
        enabled: true
      }
    })
  } else {
    // Raw body
    bodyType.value = 'raw'
    currentBody.value = storeBody
    
    // Try to detect content type
    try {
      JSON.parse(storeBody)
      rawBodyType.value = 'json'
    } catch {
      if (storeBody.includes('<?xml')) {
        rawBodyType.value = 'xml'
      } else if (storeBody.includes('<!DOCTYPE') || storeBody.includes('<html')) {
        rawBodyType.value = 'html'
      } else {
        rawBodyType.value = 'text'
      }
    }
  }
}

// Watch for changes from store
watch(() => requestStore.currentRequest.body, (newBody) => {
  if (bodyType.value === 'raw' && newBody !== currentBody.value) {
    currentBody.value = newBody || ''
  }
}, { deep: true })

// Initialize
onMounted(() => {
  loadBodyFromStore()
  
  // Add initial fields if none exist
  if (bodyType.value === 'form-data' && formData.value.length === 0) {
    addFormField()
  }
  
  if (bodyType.value === 'x-www-form-urlencoded' && urlEncodedData.value.length === 0) {
    addUrlEncodedField()
  }
})
</script>

<style scoped>
.request-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-field,
.url-encoded-field {
  border-bottom: 1px solid #f3f4f6;
  padding-bottom: 0.5rem;
}

.form-field:last-child,
.url-encoded-field:last-child {
  border-bottom: none;
}

.raw-body-editor textarea {
  resize: none;
}
</style>