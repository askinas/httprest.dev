<template>
  <div class="request-actions">
    <div class="flex items-center justify-between p-4 bg-background border-t">
      <!-- Environment Selector -->
      <div class="flex items-center gap-3">
        <label class="text-sm font-medium text-muted-foreground">Environment:</label>
        <Select 
          v-model="selectedEnvironment" 
          @update:model-value="onEnvironmentChange"
          class="w-48"
        >
          <option value="">No Environment</option>
          <option 
            v-for="env in environments" 
            :key="env.id" 
            :value="env.id"
          >
            {{ env.name }}
          </option>
        </Select>
        <Button
          variant="ghost"
          size="sm"
          @click="showEnvironmentDetails = !showEnvironmentDetails"
          v-if="activeEnvironment"
          title="Show environment variables"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </Button>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          @click="showHistory = !showHistory"
          :class="{ 'bg-accent': showHistory }"
        >
          <svg class="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          History
        </Button>
        
        <Button
          variant="outline"
          size="sm"
          @click="clearRequest"
          :disabled="isRequestEmpty"
        >
          <svg class="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Clear
        </Button>

        <Button
          variant="outline"
          size="sm"
          @click="duplicateRequest"
          :disabled="isRequestEmpty"
        >
          <svg class="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Duplicate
        </Button>

        <Button
          variant="outline"
          size="sm"
          @click="showCollectionModal = true"
          :disabled="isRequestEmpty"
        >
          <svg class="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
          </svg>
          Save
        </Button>
      </div>
    </div>

    <!-- Environment Details Panel -->
    <div v-if="showEnvironmentDetails && activeEnvironment" class="environment-details p-4 bg-muted/50 border-t">
      <div class="flex items-center justify-between mb-3">
        <h4 class="font-medium">{{ activeEnvironment.name }} Variables</h4>
        <Button
          variant="ghost"
          size="sm"
          @click="showEnvironmentDetails = false"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </Button>
      </div>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          v-for="(value, key) in activeEnvironment.variables"
          :key="key"
          class="flex items-center gap-2 p-2 bg-background rounded border"
        >
          <span class="font-mono text-sm text-muted-foreground">{{ key }}:</span>
          <span class="font-mono text-sm flex-1 truncate">{{ maskSensitiveValue(key, value) }}</span>
          <Button
            variant="ghost"
            size="sm"
            @click="copyVariable(key)"
            title="Copy variable reference"
          >
            <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </Button>
        </div>
      </div>
      
      <div v-if="Object.keys(activeEnvironment.variables).length === 0" class="text-center text-muted-foreground py-4">
        No variables defined in this environment
      </div>
    </div>

    <!-- History Panel -->
    <div v-if="showHistory" class="history-panel p-4 bg-muted/50 border-t max-h-80 overflow-y-auto">
      <div class="flex items-center justify-between mb-3">
        <h4 class="font-medium">Request History</h4>
        <div class="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            @click="clearHistory"
            :disabled="history.length === 0"
            class="text-red-500 hover:text-red-700"
          >
            Clear All
          </Button>
          <Button
            variant="ghost"
            size="sm"
            @click="showHistory = false"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>
        </div>
      </div>
      
      <div class="space-y-2">
        <div
          v-for="item in recentHistory"
          :key="item.id"
          class="history-item flex items-center gap-3 p-2 bg-background rounded border hover:bg-accent cursor-pointer"
          @click="loadFromHistory(item)"
        >
          <MethodIcon :method="item.method as any" size="sm" />
          <div class="flex-1 min-w-0">
            <div class="font-mono text-sm truncate">{{ item.url }}</div>
            <div class="text-xs text-muted-foreground">{{ formatRelativeTime(item.timestamp) }}</div>
          </div>
          <div class="flex items-center gap-2">
            <div :class="getStatusClass(item.success)">
              <svg v-if="item.success" class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
              </svg>
              <svg v-else class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <Button
              variant="ghost"
              size="sm"
              @click.stop="removeFromHistory(item.id!)"
              class="text-red-500 hover:text-red-700"
            >
              <svg class="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </Button>
          </div>
        </div>
      </div>
      
      <div v-if="history.length === 0" class="text-center text-muted-foreground py-4">
        No request history available
      </div>
      
      <div v-if="history.length > recentHistory.length" class="text-center mt-3">
        <Button
          variant="outline"
          size="sm"
          @click="loadMoreHistory"
        >
          Load More
        </Button>
      </div>
    </div>

    <!-- Save to Collection Modal -->
    <div v-if="showCollectionModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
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
          <Button variant="outline" @click="showCollectionModal = false">
            Cancel
          </Button>
          <Button @click="saveToCollection" :disabled="!canSaveToCollection">
            Save
          </Button>
        </div>
      </div>
    </div>

    <!-- Request Summary -->
    <div class="request-summary p-3 bg-muted/30 border-t text-sm text-muted-foreground">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-4">
          <span>{{ requestStore.currentRequest.method }} {{ requestStore.currentRequest.url || 'No URL' }}</span>
          <span v-if="headerCount > 0">{{ headerCount }} headers</span>
          <span v-if="paramCount > 0">{{ paramCount }} params</span>
          <span v-if="hasBody">Body: {{ getBodyType() }}</span>
        </div>
        <div class="flex items-center gap-2">
          <span v-if="isModified" class="text-orange-600">Modified</span>
          <span v-if="lastSaved" class="text-green-600">Saved {{ formatRelativeTime(lastSaved) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRequestStore } from '@/stores/requestStore'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Textarea from '@/components/ui/Textarea.vue'
import MethodIcon from '@/components/icons/MethodIcon.vue'

// Store instances
const requestStore = useRequestStore()
const dataStore = useDataStore()
const uiStore = useUIStore()

// Component state
const selectedEnvironment = ref<string>('')
const showEnvironmentDetails = ref(false)
const showHistory = ref(false)
const showCollectionModal = ref(false)
const selectedCollection = ref('')
const requestName = ref('')
const requestDescription = ref('')

// Computed properties
const environments = computed(() => dataStore.environments)
const activeEnvironment = computed(() => dataStore.activeEnvironment)
const collections = computed(() => dataStore.collections)
const history = computed(() => dataStore.history)
const recentHistory = computed(() => dataStore.recentHistory)

const isRequestEmpty = computed(() => {
  const req = requestStore.currentRequest
  return !req.url && 
         Object.keys(req.headers).length === 0 && 
         Object.keys(req.queryParams).length === 0 && 
         !req.body
})

const headerCount = computed(() => Object.keys(requestStore.currentRequest.headers).length)
const paramCount = computed(() => Object.keys(requestStore.currentRequest.queryParams).length)
const hasBody = computed(() => !!requestStore.currentRequest.body)
const isModified = computed(() => requestStore.isModified)
const lastSaved = computed(() => requestStore.lastSavedAt)

const canSaveToCollection = computed(() => {
  return selectedCollection.value && requestName.value.trim() !== ''
})

// Methods
const onEnvironmentChange = async (envId: string) => {
  if (envId) {
    await dataStore.setActiveEnvironment(Number(envId))
  } else {
    await dataStore.clearActiveEnvironment()
  }
  uiStore.showSuccess('Environment Changed', 'Active environment updated')
}

const clearRequest = () => {
  requestStore.clearRequest()
  uiStore.showSuccess('Request Cleared', 'Request has been cleared')
}

const duplicateRequest = () => {
  requestStore.duplicateRequest()
  uiStore.showSuccess('Request Duplicated', 'Request has been duplicated')
}

const loadFromHistory = async (item: any) => {
  try {
    await requestStore.loadFromHistory(item.id)
    showHistory.value = false
    uiStore.showSuccess('Request Loaded', 'Request loaded from history')
  } catch (error) {
    uiStore.showError('Load Failed', 'Failed to load request from history')
  }
}

const removeFromHistory = async (id: number) => {
  try {
    await dataStore.deleteHistoryItem(id)
    uiStore.showSuccess('Removed', 'Request removed from history')
  } catch (error) {
    uiStore.showError('Remove Failed', 'Failed to remove request from history')
  }
}

const clearHistory = async () => {
  try {
    await dataStore.clearHistory()
    uiStore.showSuccess('History Cleared', 'All request history has been cleared')
  } catch (error) {
    uiStore.showError('Clear Failed', 'Failed to clear request history')
  }
}

const loadMoreHistory = async () => {
  try {
    await dataStore.loadMoreHistory()
  } catch (error) {
    uiStore.showError('Load Failed', 'Failed to load more history')
  }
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
    showCollectionModal.value = false
    selectedCollection.value = ''
    requestName.value = ''
    requestDescription.value = ''
  } catch (error) {
    uiStore.showError('Save Failed', 'Failed to save request to collection')
  }
}

const copyVariable = async (key: string) => {
  try {
    await navigator.clipboard.writeText(`{{${key}}}`)
    uiStore.showSuccess('Copied', `Variable reference {{${key}}} copied to clipboard`)
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy variable reference')
  }
}

const maskSensitiveValue = (key: string, value: string) => {
  const sensitiveKeys = ['password', 'token', 'secret', 'key', 'auth']
  const isSensitive = sensitiveKeys.some(k => key.toLowerCase().includes(k))
  
  if (isSensitive && value.length > 4) {
    return value.substring(0, 2) + '•'.repeat(Math.min(value.length - 4, 10)) + value.substring(value.length - 2)
  }
  
  return value
}

const getStatusClass = (success: boolean) => {
  return success 
    ? 'text-green-600 bg-green-100 rounded-full p-1' 
    : 'text-red-600 bg-red-100 rounded-full p-1'
}

const getBodyType = () => {
  const body = requestStore.currentRequest.body
  if (!body) return 'None'
  
  try {
    JSON.parse(body)
    return 'JSON'
  } catch {
    if (body.includes('=') && !body.includes('\n')) {
      return 'Form'
    }
    return 'Text'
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

// Initialize
onMounted(() => {
  // Set selected environment from active environment
  if (activeEnvironment.value) {
    selectedEnvironment.value = activeEnvironment.value.id!.toString()
  }
})
</script>

<style scoped>
.request-actions {
  @apply border-t bg-background;
}

.environment-details {
  @apply border-t;
}

.history-panel {
  @apply border-t;
}

.history-item {
  @apply transition-colors;
}

.request-summary {
  @apply border-t;
}
</style>