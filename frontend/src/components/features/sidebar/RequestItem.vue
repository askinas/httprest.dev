<template>
  <div 
    class="group relative"
    :class="{ 'opacity-50': isDragging }"
  >
    <div
      :class="getRequestClass()"
      :draggable="true"
      @dragstart="handleDragStart"
      @dragend="handleDragEnd"
      @click="handleClick"
      @contextmenu="showContextMenu"
    >
      <div class="flex items-center flex-1 min-w-0">
        <!-- Method Badge -->
        <MethodIcon 
          :method="request.method" 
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
                <div v-if="request.description" class="text-xs text-muted-foreground">
                  •
                </div>
              </div>
              <div class="text-xs text-muted-foreground truncate mt-0.5">
                <span v-html="highlightedUrl" />
              </div>
            </div>
            
            <!-- Status Indicator -->
            <div class="flex items-center gap-1 ml-2 flex-shrink-0">
              <div 
                v-if="lastExecutionStatus"
                class="w-2 h-2 rounded-full"
                :class="lastExecutionStatus.success ? 'bg-green-500' : 'bg-red-500'"
                :title="lastExecutionStatus.success ? 'Last execution successful' : 'Last execution failed'"
              />
              <Badge 
                v-if="isModified"
                variant="outline" 
                size="sm"
                class="text-xs"
              >
                Modified
              </Badge>
            </div>
          </div>
          
          <!-- Request Description -->
          <div v-if="request.description" class="text-xs text-muted-foreground truncate mt-1">
            {{ request.description }}
          </div>
          
          <!-- Request Metadata -->
          <div class="text-xs text-muted-foreground flex items-center gap-2 mt-1">
            <span>{{ formatDate(request.updated_at) }}</span>
            <span v-if="request.headers && Object.keys(request.headers).length > 0">
              • {{ Object.keys(request.headers).length }} headers
            </span>
            <span v-if="request.body">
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
          @click.stop="duplicateRequest"
          class="h-6 w-6"
          :title="'Duplicate ' + request.name"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          @click.stop="showMore = !showMore"
          class="h-6 w-6"
          :aria-label="'More options for ' + request.name"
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
        @click="selectRequest"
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
        @click="editRequest"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
        Edit Details
      </button>
      
      <button
        @click="duplicateRequest"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Duplicate
      </button>
      
      <div class="border-t my-1"></div>
      
      <button
        @click="showMoveMenu = true"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12h18m-9-9l9 9-9 9"/>
        </svg>
        Move to Collection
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
      
      <div class="border-t my-1"></div>
      
      <button
        @click="deleteRequest"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent text-destructive flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c0-1 1-2 2-2v2"/>
        </svg>
        Delete
      </button>
    </div>

    <!-- Move Menu -->
    <div
      v-if="showMoveMenu"
      class="fixed bg-background border rounded-lg shadow-lg py-2 z-50 min-w-[200px] max-h-[300px] overflow-y-auto"
      :style="{ left: (contextMenuPosition.x + 180) + 'px', top: contextMenuPosition.y + 'px' }"
    >
      <div class="px-3 py-2 text-xs text-muted-foreground border-b">
        Move to Collection
      </div>
      <button
        v-for="collection in availableCollections"
        :key="collection.id"
        @click="moveToCollection(collection.id!)"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
        :disabled="collection.id === collectionId"
      >
        <div 
          class="w-3 h-3 rounded-full"
          :style="{ backgroundColor: collection.color || '#3b82f6' }"
        />
        <span :class="{ 'text-muted-foreground': collection.id === collectionId }">
          {{ collection.name }}
        </span>
        <span v-if="collection.id === collectionId" class="text-xs text-muted-foreground ml-auto">
          Current
        </span>
      </button>
    </div>

    <!-- Edit Modal -->
    <div 
      v-if="showEditModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showEditModal = false"
    >
      <div 
        class="bg-background p-6 rounded-lg border max-w-md w-full mx-4"
        @click.stop
      >
        <h3 class="text-lg font-semibold mb-4">Edit Request</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Name</label>
            <input 
              v-model="editForm.name"
              class="w-full p-2 border rounded"
              placeholder="Request name"
            />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Description</label>
            <textarea 
              v-model="editForm.description"
              class="w-full p-2 border rounded h-20"
              placeholder="Request description (optional)"
            />
          </div>
          <div class="flex justify-end gap-2">
            <Button variant="outline" @click="showEditModal = false">Cancel</Button>
            <Button @click="saveEdit">Save</Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useDataStore } from '@/stores/dataStore'
import { useRequestStore } from '@/stores/requestStore'
import { useUIStore } from '@/stores/uiStore'
import type { SavedRequest } from '@/lib/db'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import MethodIcon from '@/components/icons/MethodIcon.vue'

interface Props {
  request: SavedRequest
  collectionId: number
  searchQuery: string
}

interface Emits {
  (e: 'selected', requestId: number): void
  (e: 'duplicated', requestId: number): void
  (e: 'deleted', requestId: number): void
  (e: 'moved', requestId: number, targetCollectionId: number): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const dataStore = useDataStore()
const requestStore = useRequestStore()
const uiStore = useUIStore()

// Local state
const isDragging = ref(false)
const isSelected = ref(false)
const showContextMenuFlag = ref(false)
const contextMenu = ref<HTMLElement>()
const contextMenuPosition = ref({ x: 0, y: 0 })
const showMoveMenu = ref(false)
const showMore = ref(false)
const showEditModal = ref(false)

// Edit form
const editForm = ref({
  name: '',
  description: ''
})

// Computed properties
const highlightedName = computed(() => {
  if (!props.searchQuery) return props.request.name
  const regex = new RegExp(`(${props.searchQuery})`, 'gi')
  return props.request.name.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-900">$1</mark>')
})

const highlightedUrl = computed(() => {
  if (!props.searchQuery) return props.request.url
  const regex = new RegExp(`(${props.searchQuery})`, 'gi')
  return props.request.url.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-900">$1</mark>')
})

const lastExecutionStatus = computed(() => {
  // This would come from history or execution tracking
  // For now, return null
  return null
})

const isModified = computed(() => {
  // Check if current request matches this saved request
  const current = requestStore.currentRequest
  return current.method === props.request.method && 
         current.url === props.request.url &&
         JSON.stringify(current.headers) === JSON.stringify(props.request.headers) &&
         current.body === props.request.body
})

const availableCollections = computed(() => {
  return dataStore.collections.filter(c => c.id !== props.collectionId)
})

// Methods
const getRequestClass = () => {
  return [
    'flex items-center p-2 rounded cursor-pointer transition-colors',
    'hover:bg-accent',
    {
      'bg-accent': isSelected.value,
      'opacity-50': isDragging.value
    }
  ]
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

const handleClick = () => {
  selectRequest()
}

const selectRequest = () => {
  emit('selected', props.request.id!)
  showContextMenuFlag.value = false
}

const showContextMenu = (event: MouseEvent) => {
  event.preventDefault()
  contextMenuPosition.value = { x: event.clientX, y: event.clientY }
  showContextMenuFlag.value = true
  showMoveMenu.value = false
}

const editRequest = () => {
  editForm.value = {
    name: props.request.name,
    description: props.request.description || ''
  }
  showEditModal.value = true
  showContextMenuFlag.value = false
}

const saveEdit = async () => {
  try {
    await dataStore.updateRequest(props.request.id!, {
      name: editForm.value.name,
      description: editForm.value.description
    })
    showEditModal.value = false
    uiStore.showSuccess('Request updated', 'Request details have been updated successfully')
  } catch (error) {
    uiStore.showError('Failed to update request', error instanceof Error ? error.message : 'Unknown error')
  }
}

const duplicateRequest = () => {
  emit('duplicated', props.request.id!)
  showContextMenuFlag.value = false
}

const deleteRequest = () => {
  if (confirm(`Are you sure you want to delete "${props.request.name}"?`)) {
    emit('deleted', props.request.id!)
  }
  showContextMenuFlag.value = false
}

const moveToCollection = (targetCollectionId: number) => {
  emit('moved', props.request.id!, targetCollectionId)
  showContextMenuFlag.value = false
  showMoveMenu.value = false
}

const copyUrl = async () => {
  try {
    await navigator.clipboard.writeText(props.request.url)
    uiStore.showSuccess('URL copied', 'Request URL has been copied to clipboard')
  } catch (error) {
    uiStore.showError('Failed to copy URL', 'Could not copy URL to clipboard')
  }
  showContextMenuFlag.value = false
}

const copyCurl = async () => {
  try {
    let curl = `curl -X ${props.request.method} "${props.request.url}"`
    
    // Add headers
    Object.entries(props.request.headers).forEach(([key, value]) => {
      curl += ` -H "${key}: ${value}"`
    })
    
    // Add body
    if (props.request.body) {
      curl += ` -d '${props.request.body}'`
    }
    
    await navigator.clipboard.writeText(curl)
    uiStore.showSuccess('cURL copied', 'Request has been copied as cURL command')
  } catch (error) {
    uiStore.showError('Failed to copy cURL', 'Could not copy cURL to clipboard')
  }
  showContextMenuFlag.value = false
}

// Drag and drop handlers
const handleDragStart = (event: DragEvent) => {
  isDragging.value = true
  event.dataTransfer!.effectAllowed = 'move'
  event.dataTransfer!.setData('text/plain', JSON.stringify({
    type: 'request',
    id: props.request.id,
    collectionId: props.collectionId
  }))
}

const handleDragEnd = () => {
  isDragging.value = false
}

// Click outside handler
const handleClickOutside = (event: Event) => {
  if (showContextMenuFlag.value && contextMenu.value && !contextMenu.value.contains(event.target as Node)) {
    showContextMenuFlag.value = false
    showMoveMenu.value = false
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