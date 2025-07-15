<template>
  <div 
    class="mb-2"
    :class="{ 'opacity-50': isDragging }"
  >
    <!-- Collection Header -->
    <div 
      :class="getCollectionClass()"
      :draggable="true"
      @dragstart="handleDragStart"
      @dragend="handleDragEnd"
      @contextmenu="showContextMenu"
      @click="handleClick"
    >
      <div class="flex items-center flex-1 min-w-0">
        <!-- Expand/Collapse Button -->
        <Button
          variant="ghost"
          size="icon"
          @click.stop="toggleExpansion"
          class="h-6 w-6 mr-1 flex-shrink-0"
          :aria-label="collection.isExpanded ? 'Collapse collection' : 'Expand collection'"
        >
          <ChevronIcon 
            :direction="collection.isExpanded ? 'down' : 'right'" 
            :size="12"
          />
        </Button>

        <!-- Collection Color Indicator -->
        <div 
          class="w-3 h-3 rounded-full mr-2 flex-shrink-0 cursor-pointer"
          :style="{ backgroundColor: collection.color || '#3b82f6' }"
          @click.stop="showColorPicker = true"
          :title="'Collection color: ' + (collection.color || '#3b82f6')"
        />

        <!-- Collection Name -->
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between">
            <div class="flex-1 min-w-0">
              <input
                v-if="isEditing"
                ref="nameInput"
                v-model="editName"
                @blur="saveEdit"
                @keydown="handleKeydown"
                @click.stop
                class="bg-transparent border-none outline-none text-sm font-medium w-full"
                :placeholder="collection.name"
              />
              <span 
                v-else
                class="font-medium text-sm truncate block"
                :class="{ 'text-primary': isSelected }"
                v-html="highlightedName"
              />
            </div>
            
            <!-- Request Count Badge -->
            <Badge 
              variant="secondary" 
              size="sm"
              class="ml-2 flex-shrink-0"
            >
              {{ collection.requestsCount }}
            </Badge>
          </div>
          
          <!-- Collection Description -->
          <div v-if="collection.description && !isEditing" class="text-xs text-muted-foreground truncate">
            {{ collection.description }}
          </div>
          
          <!-- Collection Stats -->
          <div class="text-xs text-muted-foreground flex items-center gap-2 mt-1">
            <span>Updated {{ formatDate(collection.updated_at) }}</span>
            <span v-if="collection.requests.length > 0">
              • {{ getMethodStats() }}
            </span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="icon"
          @click.stop="addRequest"
          class="h-6 w-6"
          :title="'Add request to ' + collection.name"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          @click.stop="showMore = !showMore"
          class="h-6 w-6"
          :aria-label="'More options for ' + collection.name"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="1"/>
            <circle cx="12" cy="5" r="1"/>
            <circle cx="12" cy="19" r="1"/>
          </svg>
        </Button>
      </div>
    </div>

    <!-- Collection Requests -->
    <div 
      v-if="collection.isExpanded && collection.requests.length > 0"
      class="ml-4 mt-1 space-y-1"
    >
      <div
        ref="requestsContainer"
        @dragover.prevent
        @drop="handleRequestDrop"
      >
        <RequestItem
          v-for="request in collection.requests"
          :key="request.id"
          :request="request"
          :collection-id="collection.id!"
          :search-query="searchQuery"
          @selected="$emit('request-selected', request.id!)"
          @duplicated="$emit('request-duplicated', request.id!)"
          @deleted="$emit('request-deleted', request.id!)"
          @moved="$emit('request-moved', request.id!, $event)"
        />
      </div>
      
      <!-- Add Request Button -->
      <div class="p-2 rounded border-2 border-dashed border-muted-foreground/20 hover:border-muted-foreground/40 transition-colors">
        <Button
          variant="ghost"
          size="sm"
          @click="addRequest"
          class="w-full justify-start text-muted-foreground hover:text-foreground"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mr-2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Add Request
        </Button>
      </div>
    </div>

    <!-- Empty State -->
    <div 
      v-else-if="collection.isExpanded && collection.requests.length === 0"
      class="ml-4 mt-1 p-4 rounded border-2 border-dashed border-muted-foreground/20 text-center"
    >
      <div class="text-muted-foreground text-sm">
        <p>No requests in this collection</p>
        <Button
          variant="ghost"
          size="sm"
          @click="addRequest"
          class="mt-2"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mr-2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Add First Request
        </Button>
      </div>
    </div>

    <!-- Context Menu -->
    <div
      v-if="showContextMenu"
      ref="contextMenu"
      class="fixed bg-background border rounded-lg shadow-lg py-2 z-50 min-w-[160px]"
      :style="{ left: contextMenuPosition.x + 'px', top: contextMenuPosition.y + 'px' }"
    >
      <button
        @click="startEditing"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
        Rename
      </button>
      
      <button
        @click="duplicateCollection"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Duplicate
      </button>
      
      <button
        @click="exportCollection"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
          <line x1="12" y1="18" x2="12" y2="12"/>
          <polyline points="9,15 12,12 15,15"/>
        </svg>
        Export
      </button>
      
      <div class="border-t my-1"></div>
      
      <button
        @click="deleteCollection"
        class="w-full px-3 py-2 text-left text-sm hover:bg-accent text-destructive flex items-center gap-2"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c0-1 1-2 2-2v2"/>
        </svg>
        Delete
      </button>
    </div>

    <!-- Color Picker -->
    <div
      v-if="showColorPicker"
      class="fixed bg-background border rounded-lg shadow-lg p-3 z-50"
      :style="{ left: colorPickerPosition.x + 'px', top: colorPickerPosition.y + 'px' }"
    >
      <div class="grid grid-cols-6 gap-2">
        <div
          v-for="color in predefinedColors"
          :key="color"
          class="w-6 h-6 rounded cursor-pointer ring-2 ring-transparent hover:ring-muted-foreground/20"
          :class="{ 'ring-primary': collection.color === color }"
          :style="{ backgroundColor: color }"
          @click="changeColor(color)"
        />
      </div>
      <div class="mt-2 pt-2 border-t">
        <input
          type="color"
          :value="collection.color || '#3b82f6'"
          @input="changeColor(($event.target as HTMLInputElement).value)"
          class="w-full h-8 rounded border cursor-pointer"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import type { CollectionWithRequests } from '@/stores/dataStore'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import ChevronIcon from '@/components/icons/ChevronIcon.vue'
import RequestItem from './RequestItem.vue'

interface Props {
  collection: CollectionWithRequests
  searchQuery: string
  isDragging: boolean
}

interface Emits {
  (e: 'toggle-expansion', collectionId: number): void
  (e: 'rename', collectionId: number, newName: string): void
  (e: 'delete', collectionId: number): void
  (e: 'duplicate', collectionId: number): void
  (e: 'export', collectionId: number): void
  (e: 'color-change', collectionId: number, color: string): void
  (e: 'drag-start', collection: CollectionWithRequests): void
  (e: 'drag-end'): void
  (e: 'request-selected', requestId: number): void
  (e: 'request-duplicated', requestId: number): void
  (e: 'request-deleted', requestId: number): void
  (e: 'request-moved', requestId: number, targetCollectionId: number): void
  (e: 'add-request', collectionId: number): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// Local state
const isEditing = ref(false)
const editName = ref('')
const nameInput = ref<HTMLInputElement>()
const showContextMenu = ref(false)
const contextMenu = ref<HTMLElement>()
const contextMenuPosition = ref({ x: 0, y: 0 })
const showColorPicker = ref(false)
const colorPickerPosition = ref({ x: 0, y: 0 })
const showMore = ref(false)
const isSelected = ref(false)
const requestsContainer = ref<HTMLElement>()

// Predefined colors
const predefinedColors = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b',
  '#8b5cf6', '#f97316', '#06b6d4', '#84cc16',
  '#ec4899', '#6b7280', '#1f2937', '#7c3aed'
]

// Computed properties
const highlightedName = computed(() => {
  if (!props.searchQuery) return props.collection.name
  const regex = new RegExp(`(${props.searchQuery})`, 'gi')
  return props.collection.name.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-900">$1</mark>')
})

// Methods
const getCollectionClass = () => {
  return [
    'flex items-center p-2 rounded cursor-pointer group transition-colors',
    'hover:bg-accent',
    {
      'bg-accent': isSelected.value,
      'ring-2 ring-primary': props.collection.isExpanded,
      'opacity-50': props.isDragging
    }
  ]
}

const getMethodStats = () => {
  const methods = props.collection.requests.reduce((acc, req) => {
    acc[req.method] = (acc[req.method] || 0) + 1
    return acc
  }, {} as Record<string, number>)
  
  return Object.entries(methods)
    .map(([method, count]) => `${count} ${method}`)
    .join(', ')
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

const toggleExpansion = () => {
  emit('toggle-expansion', props.collection.id!)
}

const handleClick = (event: MouseEvent) => {
  if (event.detail === 2) { // Double click
    startEditing()
  }
}

const startEditing = () => {
  isEditing.value = true
  editName.value = props.collection.name
  showContextMenu.value = false
  nextTick(() => {
    nameInput.value?.focus()
    nameInput.value?.select()
  })
}

const saveEdit = () => {
  if (editName.value.trim() && editName.value !== props.collection.name) {
    emit('rename', props.collection.id!, editName.value.trim())
  }
  isEditing.value = false
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter') {
    saveEdit()
  } else if (event.key === 'Escape') {
    isEditing.value = false
    editName.value = props.collection.name
  }
}

const showContextMenuHandler = (event: MouseEvent) => {
  event.preventDefault()
  contextMenuPosition.value = { x: event.clientX, y: event.clientY }
  showContextMenu.value = true
}

const showColorPickerHandler = (event: MouseEvent) => {
  event.preventDefault()
  colorPickerPosition.value = { x: event.clientX, y: event.clientY }
  showColorPicker.value = true
}

const changeColor = (color: string) => {
  emit('color-change', props.collection.id!, color)
  showColorPicker.value = false
}

const duplicateCollection = () => {
  emit('duplicate', props.collection.id!)
  showContextMenu.value = false
}

const exportCollection = () => {
  emit('export', props.collection.id!)
  showContextMenu.value = false
}

const deleteCollection = () => {
  if (confirm(`Are you sure you want to delete "${props.collection.name}"? This will also delete all requests in this collection.`)) {
    emit('delete', props.collection.id!)
  }
  showContextMenu.value = false
}

const addRequest = () => {
  emit('add-request', props.collection.id!)
}

// Drag and drop handlers
const handleDragStart = (event: DragEvent) => {
  event.dataTransfer!.effectAllowed = 'move'
  event.dataTransfer!.setData('text/plain', JSON.stringify({
    type: 'collection',
    id: props.collection.id
  }))
  emit('drag-start', props.collection)
}

const handleDragEnd = () => {
  emit('drag-end')
}

const handleRequestDrop = (event: DragEvent) => {
  event.preventDefault()
  const data = JSON.parse(event.dataTransfer!.getData('text/plain'))
  
  if (data.type === 'request' && data.collectionId !== props.collection.id) {
    emit('request-moved', data.id, props.collection.id!)
  }
}

// Click outside handler
const handleClickOutside = (event: Event) => {
  if (showContextMenu.value && contextMenu.value && !contextMenu.value.contains(event.target as Node)) {
    showContextMenu.value = false
  }
  if (showColorPicker.value && !(event.target as Element).closest('.color-picker')) {
    showColorPicker.value = false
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