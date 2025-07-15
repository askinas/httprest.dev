<template>
  <div 
    class="group relative"
    :class="{ 'opacity-75': isDeleted }"
  >
    <div
      :class="getHistoryItemClass()"
      @click="handleClick"
      @contextmenu="showContextMenu"
    >
      <div class="flex items-center flex-1 min-w-0">
        <!-- Method Badge -->
        <MethodIcon 
          :method="item.method" 
          size="sm" 
          class="mr-2 flex-shrink-0"
        />

        <!-- Request Details -->
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <span 
                  class="text-sm font-medium truncate"
                  :class="{ 'text-primary': isSelected }"
                  v-html="highlightedName"
                />
                <div 
                  v-if="item.success"
                  class="w-2 h-2 rounded-full bg-green-500 flex-shrink-0"
                  title="Request successful"
                />
                <div 
                  v-else
                  class="w-2 h-2 rounded-full bg-red-500 flex-shrink-0"
                  title="Request failed"
                />
              </div>
              <div class="text-xs text-muted-foreground truncate mt-0.5">
                <span v-html="highlightedUrl" />
              </div>
            </div>
            
            <!-- Status and Time -->
            <div class="flex items-center gap-2 ml-2 flex-shrink-0">
              <StatusBadge 
                v-if="item.response?.status"
                :status-code="item.response.status" 
                size="sm"
              />
              <span class="text-xs text-muted-foreground">
                {{ formatTime(item.timestamp) }}
              </span>
            </div>
          </div>
          
          <!-- Error Message -->
          <div v-if="item.error" class="text-xs text-red-500 truncate mt-1">
            {{ item.error }}
          </div>
          
          <!-- Request Metadata -->
          <div class="text-xs text-muted-foreground flex items-center gap-2 mt-1">
            <span>{{ formatDate(item.timestamp) }}</span>
            <span v-if="item.response?.time">
              • {{ item.response.time }}ms
            </span>
            <span v-if="item.response?.size">
              • {{ formatSize(item.response.size) }}
            </span>
            <span v-if="item.headers && Object.keys(item.headers).length > 0">
              • {{ Object.keys(item.headers).length }} headers
            </span>
            <span v-if="item.body">
              • Body
            </span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="icon"
          @click.stop="saveToCollection"
          class="h-6 w-6"
          :title="'Save to collection'"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
          </svg>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          @click.stop="showMore = !showMore"
          class="h-6 w-6"
          :aria-label="'More options'"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="1"/>
            <circle cx="12" cy="5" r="1"/>
            <circle cx="12" cy="19" r="1"/>
          </svg>
        </Button>
      </div>
    </div>

    <!-- Context Menu -->
    <div
      v-if="showContextMenuFlag"
      ref="contextMenu"
      class="fixed bg-background border rounded-lg shadow-lg py-2 z-50 min-w-[180px]"
      :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
    >
      <button
        @click="loadRequest"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 12l2 2 4-4"/>
          <path d="M21 12c-1 0-3-1-3-3s2-3 3-3 3 1 3 3-2 3-3 3"/>
          <path d="M3 12c1 0 3-1 3-3s-2-3-3-3-3 1-3 3 2 3 3 3"/>
        </svg>
        Load Request
      </button>
      
      <button
        @click="showSaveMenu = true"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
        </svg>
        Save to Collection
      </button>
      
      <button
        @click="copyUrl"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Copy URL
      </button>
      
      <button
        @click="copyCurl"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
        </svg>
        Copy as cURL
      </button>
      
      <button
        @click="showDetails = true"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 1v6m0 6v6"/>
        </svg>
        View Details
      </button>
      
      <div class="border-t my-1"></div>
      
      <button
        @click="deleteItem"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent text-destructive flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c0-1 1-2 2-2v2"/>
        </svg>
        Delete
      </button>
    </div>

    <!-- Save to Collection Menu -->
    <div
      v-if="showSaveMenu"
      class="fixed bg-background border rounded-lg shadow-lg py-2 z-50 min-w-[200px] max-h-[300px] overflow-y-auto"
      :style="{ left: (contextMenuPosition.x + 180) + 'px', top: contextMenuPosition.y + 'px' }"
    >
      <div class="px-3 py-2 text-xs text-muted-foreground border-b">
        Save to Collection
      </div>
      <button
        v-for="collection in collections"
        :key="collection.id"
        @click="saveToSpecificCollection(collection.id!)"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <div 
          class="w-3 h-3 rounded-full flex-shrink-0"
          :style="{ backgroundColor: collection.color || '#3b82f6' }"
        />
        <span class="truncate">{{ collection.name }}</span>
        <Badge variant="secondary" size="sm" class="ml-auto">
          {{ collection.requestsCount }}
        </Badge>
      </button>
    </div>

    <!-- Details Modal -->
    <div 
      v-if="showDetails"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showDetails = false"
    >
      <div 
        class="bg-background p-6 rounded-lg border max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto"
        @click.stop
      >
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold">Request Details</h3>
          <Button variant="ghost" size="icon" @click="showDetails = false">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </Button>
        </div>
        
        <div class="space-y-4">
          <!-- Basic Info -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">Method</label>
              <div class="flex items-center gap-2">
                <MethodIcon :method="item.method" size="sm" />
                <span>{{ item.method }}</span>
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Status</label>
              <div class="flex items-center gap-2">
                <StatusBadge 
                  v-if="item.response?.status"
                  :status-code="item.response.status" 
                  size="sm"
                />
                <span v-else-if="item.success" class="text-green-600">Success</span>
                <span v-else class="text-red-600">Failed</span>
              </div>
            </div>
          </div>
          
          <!-- URL -->
          <div>
            <label class="block text-sm font-medium mb-1">URL</label>
            <div class="p-2 bg-muted rounded text-sm font-mono break-all">
              {{ item.url }}
            </div>
          </div>
          
          <!-- Timing -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">Timestamp</label>
              <div class="text-sm">{{ new Date(item.timestamp).toLocaleString() }}</div>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Response Time</label>
              <div class="text-sm">{{ item.response?.time || 'N/A' }}ms</div>
            </div>
          </div>
          
          <!-- Request Headers -->
          <div>
            <label class="block text-sm font-medium mb-1">Request Headers</label>
            <div v-if="Object.keys(item.headers).length > 0" class="bg-muted rounded p-2">
              <div 
                v-for="[key, value] in Object.entries(item.headers)"
                :key="key"
                class="text-sm font-mono flex"
              >
                <span class="text-blue-600 mr-2">{{ key }}:</span>
                <span>{{ value }}</span>
              </div>
            </div>
            <div v-else class="text-sm text-muted-foreground">No headers</div>
          </div>
          
          <!-- Request Body -->
          <div v-if="item.body">
            <label class="block text-sm font-medium mb-1">Request Body</label>
            <div class="bg-muted rounded p-2">
              <pre class="text-sm font-mono whitespace-pre-wrap">{{ item.body }}</pre>
            </div>
          </div>
          
          <!-- Response Headers -->
          <div v-if="item.response?.headers">
            <label class="block text-sm font-medium mb-1">Response Headers</label>
            <div class="bg-muted rounded p-2">
              <div 
                v-for="[key, value] in Object.entries(item.response.headers)"
                :key="key"
                class="text-sm font-mono flex"
              >
                <span class="text-green-600 mr-2">{{ key }}:</span>
                <span>{{ value }}</span>
              </div>
            </div>
          </div>
          
          <!-- Response Body -->
          <div v-if="item.response?.body">
            <label class="block text-sm font-medium mb-1">Response Body</label>
            <div class="bg-muted rounded p-2 max-h-40 overflow-y-auto">
              <pre class="text-sm font-mono whitespace-pre-wrap">{{ item.response.body }}</pre>
            </div>
          </div>
          
          <!-- Error -->
          <div v-if="item.error">
            <label class="block text-sm font-medium mb-1">Error</label>
            <div class="bg-red-50 border border-red-200 rounded p-2">
              <div class="text-sm text-red-700">{{ item.error }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import type { HistoryItem } from '@/lib/db'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import MethodIcon from '@/components/icons/MethodIcon.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'

interface Props {
  item: HistoryItem
  searchQuery: string
}

interface Emits {
  (e: 'selected', historyId: number): void
  (e: 'deleted', historyId: number): void
  (e: 'save-to-collection', historyId: number, collectionId: number): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const dataStore = useDataStore()
const uiStore = useUIStore()

// Local state
const isSelected = ref(false)
const isDeleted = ref(false)
const showContextMenuFlag = ref(false)
const contextMenu = ref<HTMLElement>()
const contextMenuPosition = ref({ x: 0, y: 0 })
const showSaveMenu = ref(false)
const showMore = ref(false)
const showDetails = ref(false)

// Computed properties
const collections = computed(() => dataStore.collections)

const highlightedName = computed(() => {
  const name = getRequestName(props.item.url)
  if (!props.searchQuery) return name
  const regex = new RegExp(`(${props.searchQuery})`, 'gi')
  return name.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-900">$1</mark>')
})

const highlightedUrl = computed(() => {
  if (!props.searchQuery) return props.item.url
  const regex = new RegExp(`(${props.searchQuery})`, 'gi')
  return props.item.url.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-900">$1</mark>')
})

// Methods
const getHistoryItemClass = () => {
  return [
    'flex items-center p-2 rounded cursor-pointer transition-colors',
    'hover:bg-accent',
    {
      'bg-accent': isSelected.value,
      'border-l-4': true,
      'border-l-green-500': props.item.success,
      'border-l-red-500': !props.item.success,
      'opacity-50': isDeleted.value
    }
  ]
}

const getRequestName = (url: string) => {
  try {
    const urlObj = new URL(url)
    return urlObj.pathname || urlObj.hostname
  } catch {
    return url
  }
}

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  
  if (diff < 60000) return 'Just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`
  
  return date.toLocaleDateString()
}

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / 1048576).toFixed(1)}MB`
}

const handleClick = () => {
  loadRequest()
}

const loadRequest = () => {
  emit('selected', props.item.id!)
  showContextMenuFlag.value = false
}

const showContextMenu = (event: MouseEvent) => {
  event.preventDefault()
  contextMenuPosition.value = { x: event.clientX, y: event.clientY }
  showContextMenuFlag.value = true
  showSaveMenu.value = false
}

const saveToCollection = () => {
  showSaveMenu.value = true
}

const saveToSpecificCollection = (collectionId: number) => {
  emit('save-to-collection', props.item.id!, collectionId)
  showContextMenuFlag.value = false
  showSaveMenu.value = false
}

const copyUrl = async () => {
  try {
    await navigator.clipboard.writeText(props.item.url)
    uiStore.showSuccess('URL copied', 'Request URL has been copied to clipboard')
  } catch (error) {
    uiStore.showError('Failed to copy URL', 'Could not copy URL to clipboard')
  }
  showContextMenuFlag.value = false
}

const copyCurl = async () => {
  try {
    let curl = `curl -X ${props.item.method} "${props.item.url}"`
    
    // Add headers
    Object.entries(props.item.headers).forEach(([key, value]) => {
      curl += ` -H "${key}: ${value}"`
    })
    
    // Add body
    if (props.item.body) {
      curl += ` -d '${props.item.body}'`
    }
    
    await navigator.clipboard.writeText(curl)
    uiStore.showSuccess('cURL copied', 'Request has been copied as cURL command')
  } catch (error) {
    uiStore.showError('Failed to copy cURL', 'Could not copy cURL to clipboard')
  }
  showContextMenuFlag.value = false
}

const deleteItem = () => {
  if (confirm('Are you sure you want to delete this history item?')) {
    emit('deleted', props.item.id!)
  }
  showContextMenuFlag.value = false
}

// Click outside handler
const handleClickOutside = (event: Event) => {
  if (showContextMenuFlag.value && contextMenu.value && !contextMenu.value.contains(event.target as Node)) {
    showContextMenuFlag.value = false
    showSaveMenu.value = false
  }
  if (showMore.value && !(event.target as Element).closest('.more-menu')) {
    showMore.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
mark {
  background-color: rgb(254 240 138);
  padding: 0;
  border-radius: 2px;
}

.dark mark {
  background-color: rgb(133 77 14);
}
</style>