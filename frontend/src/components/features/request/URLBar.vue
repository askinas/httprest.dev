<template>
  <div class="url-bar border-b bg-background">
    <div class="flex items-center gap-2 p-3">
      <!-- HTTP Method Selector -->
      <div class="flex-shrink-0">
        <Select 
          v-model="selectedMethod" 
          class="w-24"
          @update:model-value="onMethodChange"
        >
          <option v-for="method in httpMethods" :key="method" :value="method">
            {{ method }}
          </option>
        </Select>
      </div>

      <!-- URL Input with Auto-complete -->
      <div class="flex-1 relative">
        <Input
          v-model="currentUrl"
          type="url"
          placeholder="Enter request URL..."
          class="pr-24"
          @input="onUrlChange"
          @keydown.enter="onSendRequest"
          @focus="showAutoComplete = true"
          @blur="hideAutoComplete"
          :disabled="isLoading"
        />
        
        <!-- Variable substitution preview -->
        <div 
          v-if="hasVariables && processedUrl !== currentUrl"
          class="absolute top-full left-0 right-0 z-10 mt-1 p-2 bg-muted rounded-md border text-sm text-muted-foreground"
        >
          <div class="flex items-center gap-2">
            <span class="text-xs font-medium">Preview:</span>
            <span class="font-mono">{{ processedUrl }}</span>
          </div>
        </div>

        <!-- Auto-complete dropdown -->
        <div
          v-if="showAutoComplete && filteredHistory.length > 0"
          class="absolute top-full left-0 right-0 z-20 mt-1 max-h-60 overflow-y-auto bg-background border rounded-md shadow-lg"
        >
          <div
            v-for="item in filteredHistory"
            :key="item.id"
            class="flex items-center gap-2 p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
            @click="selectFromHistory(item)"
          >
            <MethodIcon :method="item.method as any" size="sm" />
            <span class="flex-1 font-mono text-sm truncate">{{ item.url }}</span>
            <span class="text-xs text-muted-foreground">
              {{ formatRelativeTime(item.timestamp) }}
            </span>
          </div>
        </div>

        <!-- Import from cURL button -->
        <Button
          variant="ghost"
          size="sm"
          class="absolute right-12 top-1/2 transform -translate-y-1/2"
          @click="showImportModal = true"
          :disabled="isLoading"
        >
          cURL
        </Button>
      </div>

      <!-- Send Button -->
      <Button
        @click="onSendRequest"
        :disabled="!canSend"
        :class="sendButtonClass"
        class="min-w-[80px]"
      >
        <LoadingSpinner v-if="isLoading" class="mr-2 h-4 w-4" />
        {{ isLoading ? 'Sending...' : 'Send' }}
      </Button>

      <!-- Save to Collection Button -->
      <Button
        variant="outline"
        size="sm"
        @click="showSaveModal = true"
        :disabled="!canSave"
        class="flex-shrink-0"
      >
        Save
      </Button>
    </div>

    <!-- Import cURL Modal -->
    <div v-if="showImportModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="bg-background rounded-lg p-6 max-w-2xl w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">Import from cURL</h3>
        <Textarea
          v-model="curlCommand"
          placeholder="Paste your cURL command here..."
          rows="6"
          class="mb-4"
        />
        <div class="flex justify-end gap-2">
          <Button variant="outline" @click="showImportModal = false">
            Cancel
          </Button>
          <Button @click="importFromCurl" :disabled="!curlCommand.trim()">
            Import
          </Button>
        </div>
      </div>
    </div>

    <!-- Save to Collection Modal -->
    <div v-if="showSaveModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div class="bg-background rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">Save to Collection</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Collection</label>
            <Select v-model="selectedCollection">
              <option value="">Select a collection</option>
              <option v-for="collection in collections" :key="collection.id" :value="collection.id">
                {{ collection.name }}
              </option>
            </Select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Request Name</label>
            <Input
              v-model="requestName"
              placeholder="Enter request name..."
              @keydown.enter="saveToCollection"
            />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Description (optional)</label>
            <Textarea
              v-model="requestDescription"
              placeholder="Enter request description..."
              rows="2"
            />
          </div>
        </div>
        <div class="flex justify-end gap-2 mt-6">
          <Button variant="outline" @click="showSaveModal = false">
            Cancel
          </Button>
          <Button @click="saveToCollection" :disabled="!canSaveToCollection">
            Save
          </Button>
        </div>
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
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import MethodIcon from '@/components/icons/MethodIcon.vue'

// Store instances
const requestStore = useRequestStore()
const dataStore = useDataStore()
const uiStore = useUIStore()

// HTTP Methods
const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD']

// Component state
const selectedMethod = ref(requestStore.currentRequest.method)
const currentUrl = ref(requestStore.currentRequest.url)
const showAutoComplete = ref(false)
const showImportModal = ref(false)
const showSaveModal = ref(false)
const curlCommand = ref('')
const selectedCollection = ref('')
const requestName = ref('')
const requestDescription = ref('')

// Auto-complete timeout
let autoCompleteTimeout: number | null = null

// Computed properties
const isLoading = computed(() => requestStore.execution.isLoading)
const collections = computed(() => dataStore.collections)
const recentHistory = computed(() => dataStore.recentHistory)

const processedUrl = computed(() => {
  if (!currentUrl.value) return ''
  
  // Simple variable substitution preview
  const activeEnv = dataStore.activeEnvironment
  if (!activeEnv) return currentUrl.value
  
  return currentUrl.value.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    return activeEnv.variables[trimmedKey] || match
  })
})

const hasVariables = computed(() => {
  return /\{\{[^}]+\}\}/.test(currentUrl.value)
})

const filteredHistory = computed(() => {
  if (!currentUrl.value) return recentHistory.value.slice(0, 5)
  
  const searchTerm = currentUrl.value.toLowerCase()
  return recentHistory.value
    .filter(item => item.url.toLowerCase().includes(searchTerm))
    .slice(0, 5)
})

const canSend = computed(() => {
  return !isLoading.value && 
         selectedMethod.value && 
         currentUrl.value.trim() !== ''
})

const canSave = computed(() => {
  return selectedMethod.value && 
         currentUrl.value.trim() !== '' &&
         !isLoading.value
})

const canSaveToCollection = computed(() => {
  return selectedCollection.value && 
         requestName.value.trim() !== ''
})

const sendButtonClass = computed(() => {
  const baseClass = 'transition-all duration-200'
  if (isLoading.value) {
    return `${baseClass} bg-orange-500 hover:bg-orange-600`
  }
  return `${baseClass} bg-green-500 hover:bg-green-600`
})

// Methods
const onMethodChange = (method: string) => {
  selectedMethod.value = method
  requestStore.setMethod(method)
}

const onUrlChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  currentUrl.value = target.value
  requestStore.setUrl(target.value)
  
  // Show auto-complete after typing
  if (autoCompleteTimeout) {
    clearTimeout(autoCompleteTimeout)
  }
  autoCompleteTimeout = window.setTimeout(() => {
    showAutoComplete.value = true
  }, 300)
}

const hideAutoComplete = () => {
  // Delay hiding to allow clicks on dropdown items
  setTimeout(() => {
    showAutoComplete.value = false
  }, 150)
}

const selectFromHistory = (item: any) => {
  selectedMethod.value = item.method
  currentUrl.value = item.url
  requestStore.setMethod(item.method)
  requestStore.setUrl(item.url)
  
  // Load full request from history
  if (item.id) {
    requestStore.loadFromHistory(item.id)
  }
  
  showAutoComplete.value = false
}

const onSendRequest = () => {
  if (canSend.value) {
    requestStore.sendRequest()
  }
}

const importFromCurl = () => {
  try {
    const parsed = parseCurlCommand(curlCommand.value)
    if (parsed) {
      selectedMethod.value = parsed.method
      currentUrl.value = parsed.url
      requestStore.setMethod(parsed.method)
      requestStore.setUrl(parsed.url)
      
      if (parsed.headers) {
        requestStore.setHeaders(parsed.headers)
      }
      
      if (parsed.body) {
        requestStore.setBody(parsed.body)
      }
      
      uiStore.showSuccess('Import Successful', 'cURL command imported successfully')
    }
  } catch (error) {
    uiStore.showError('Import Failed', 'Failed to parse cURL command')
  }
  
  showImportModal.value = false
  curlCommand.value = ''
}

const saveToCollection = async () => {
  if (!canSaveToCollection.value) return
  
  try {
    await requestStore.saveToCollection(
      Number(selectedCollection.value),
      requestName.value.trim(),
      requestDescription.value.trim() || undefined
    )
    
    uiStore.showSuccess('Saved', 'Request saved to collection')
    showSaveModal.value = false
    selectedCollection.value = ''
    requestName.value = ''
    requestDescription.value = ''
  } catch (error) {
    uiStore.showError('Save Failed', 'Failed to save request to collection')
  }
}

const formatRelativeTime = (timestamp: number) => {
  const now = Date.now()
  const diff = now - timestamp
  
  if (diff < 60000) return 'just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return `${Math.floor(diff / 86400000)}d ago`
}

const parseCurlCommand = (curl: string) => {
  // Basic cURL parser - this is a simplified version
  const result: any = {
    method: 'GET',
    url: '',
    headers: {},
    body: undefined
  }
  
  // Extract method
  const methodMatch = curl.match(/-X\s+([A-Z]+)/i)
  if (methodMatch) {
    result.method = methodMatch[1].toUpperCase()
  }
  
  // Extract URL
  const urlMatch = curl.match(/curl\s+['"]?([^'"]+)['"]?/) || 
                   curl.match(/['"]?(https?:\/\/[^'"]+)['"]?/)
  if (urlMatch) {
    result.url = urlMatch[1]
  }
  
  // Extract headers
  const headerMatches = curl.matchAll(/-H\s+['"]([^'"]+)['"]?/g)
  for (const match of headerMatches) {
    const [key, value] = match[1].split(':').map(s => s.trim())
    if (key && value) {
      result.headers[key] = value
    }
  }
  
  // Extract body
  const bodyMatch = curl.match(/-d\s+['"]([^'"]+)['"]?/)
  if (bodyMatch) {
    result.body = bodyMatch[1]
  }
  
  return result.url ? result : null
}

// Watch for changes to sync with store
watch(() => requestStore.currentRequest.method, (newMethod) => {
  selectedMethod.value = newMethod
})

watch(() => requestStore.currentRequest.url, (newUrl) => {
  currentUrl.value = newUrl
})

// Initialize
onMounted(() => {
  selectedMethod.value = requestStore.currentRequest.method
  currentUrl.value = requestStore.currentRequest.url
})
</script>

<style scoped>
.url-bar {
  position: sticky;
  top: 0;
  z-index: 10;
}
</style>