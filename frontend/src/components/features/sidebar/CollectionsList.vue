<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="p-3 border-b">
      <div class="flex items-center justify-between mb-2">
        <h3 class="font-medium">Collections</h3>
        <div class="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            @click="createCollection"
            :disabled="isCreating"
            aria-label="Create new collection"
          >
            <LoadingSpinner v-if="isCreating" :size="14" />
            <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            @click="showImportModal = true"
            aria-label="Import collections"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14,2 14,8 20,8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10,9 9,9 8,9"/>
            </svg>
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            @click="exportCollections"
            :disabled="collections.length === 0"
            aria-label="Export collections"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14,2 14,8 20,8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <polyline points="9,15 12,12 15,15"/>
            </svg>
          </Button>
        </div>
      </div>

      <!-- Search -->
      <SidebarSearch 
        v-model="searchQuery"
        placeholder="Search collections..."
        @clear="searchQuery = ''"
      />

      <!-- Filter Controls -->
      <div class="flex items-center gap-2 mt-2">
        <Button 
          variant="ghost" 
          size="sm" 
          @click="sortBy = sortBy === 'name' ? 'name-desc' : 'name'"
          :class="{ 'text-primary': sortBy.includes('name') }"
        >
          Name 
          <ChevronIcon 
            :direction="sortBy === 'name' ? 'up' : 'down'" 
            :size="12" 
            class="ml-1"
          />
        </Button>
        <Button 
          variant="ghost" 
          size="sm" 
          @click="sortBy = sortBy === 'updated' ? 'updated-desc' : 'updated'"
          :class="{ 'text-primary': sortBy.includes('updated') }"
        >
          Updated
          <ChevronIcon 
            :direction="sortBy === 'updated' ? 'up' : 'down'" 
            :size="12" 
            class="ml-1"
          />
        </Button>
        <Button 
          variant="ghost" 
          size="sm" 
          @click="showEmptyCollections = !showEmptyCollections"
          :class="{ 'text-primary': showEmptyCollections }"
        >
          {{ showEmptyCollections ? 'Hide' : 'Show' }} Empty
        </Button>
      </div>
    </div>

    <!-- Collections List -->
    <div class="flex-1 overflow-y-auto">
      <div v-if="isLoading" class="flex items-center justify-center p-8">
        <LoadingSpinner :size="24" />
      </div>
      
      <div v-else-if="filteredCollections.length === 0" class="p-4 text-center text-muted-foreground">
        <div class="flex flex-col items-center gap-2">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-muted-foreground/50">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <p>{{ searchQuery ? 'No collections found' : 'No collections yet' }}</p>
          <Button 
            v-if="!searchQuery" 
            variant="outline" 
            size="sm" 
            @click="createCollection"
            :disabled="isCreating"
          >
            <LoadingSpinner v-if="isCreating" :size="14" class="mr-2" />
            Create Collection
          </Button>
        </div>
      </div>

      <div v-else class="p-2">
        <!-- Drag and Drop Container -->
        <div 
          ref="collectionsContainer"
          @dragover.prevent
          @drop="handleDrop"
        >
          <CollectionItem
            v-for="collection in filteredCollections"
            :key="collection.id"
            :collection="collection"
            :search-query="searchQuery"
            :is-dragging="draggedCollection?.id === collection.id"
            @toggle-expansion="toggleExpansion"
            @rename="renameCollection"
            @delete="deleteCollection"
            @duplicate="duplicateCollection"
            @export="exportCollection"
            @color-change="updateCollectionColor"
            @drag-start="handleDragStart"
            @drag-end="handleDragEnd"
            @request-selected="handleRequestSelected"
            @request-duplicated="handleRequestDuplicated"
            @request-deleted="handleRequestDeleted"
            @request-moved="handleRequestMoved"
            @add-request="handleAddRequest"
          />
        </div>
      </div>
    </div>

    <!-- Statistics Footer -->
    <div class="p-3 border-t bg-muted/50">
      <div class="flex items-center justify-between text-xs text-muted-foreground">
        <span>{{ collections.length }} collections</span>
        <span>{{ totalRequests }} requests</span>
      </div>
    </div>

    <!-- Import Modal -->
    <div 
      v-if="showImportModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showImportModal = false"
    >
      <div 
        class="bg-background p-6 rounded-lg border max-w-md w-full mx-4"
        @click.stop
      >
        <h3 class="text-lg font-semibold mb-4">Import Collections</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Select JSON file</label>
            <input 
              type="file" 
              accept=".json"
              @change="handleFileSelect"
              class="w-full"
            />
          </div>
          <div class="flex items-center gap-2">
            <input 
              id="clearExisting"
              type="checkbox" 
              v-model="clearExistingOnImport"
              class="rounded"
            />
            <label for="clearExisting" class="text-sm">Clear existing collections</label>
          </div>
          <div class="flex justify-end gap-2">
            <Button variant="outline" @click="showImportModal = false">Cancel</Button>
            <Button 
              @click="importCollections" 
              :disabled="!selectedFile || isImporting"
            >
              <LoadingSpinner v-if="isImporting" :size="14" class="mr-2" />
              Import
            </Button>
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
import type { CollectionWithRequests } from '@/stores/dataStore'
import Button from '@/components/ui/Button.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ChevronIcon from '@/components/icons/ChevronIcon.vue'
import CollectionItem from './CollectionItem.vue'
import SidebarSearch from './SidebarSearch.vue'

const dataStore = useDataStore()
const requestStore = useRequestStore()
const uiStore = useUIStore()

// Local state
const searchQuery = ref('')
const sortBy = ref<'name' | 'name-desc' | 'updated' | 'updated-desc'>('name')
const showEmptyCollections = ref(true)
const isCreating = ref(false)
const isImporting = ref(false)
const draggedCollection = ref<CollectionWithRequests | null>(null)
const collectionsContainer = ref<HTMLElement>()

// Import modal state
const showImportModal = ref(false)
const selectedFile = ref<File | null>(null)
const clearExistingOnImport = ref(false)

// Data
const collections = computed(() => dataStore.collections)
const isLoading = computed(() => dataStore.isLoading)
const totalRequests = computed(() => dataStore.totalRequestsCount)

// Filtered and sorted collections
const filteredCollections = computed(() => {
  let filtered = collections.value

  // Filter by search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(collection => 
      collection.name.toLowerCase().includes(query) ||
      collection.description?.toLowerCase().includes(query) ||
      collection.requests.some(request => 
        request.name.toLowerCase().includes(query) ||
        request.url.toLowerCase().includes(query)
      )
    )
  }

  // Filter empty collections
  if (!showEmptyCollections.value) {
    filtered = filtered.filter(collection => collection.requestsCount > 0)
  }

  // Sort collections
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy.value) {
      case 'name':
        return a.name.localeCompare(b.name)
      case 'name-desc':
        return b.name.localeCompare(a.name)
      case 'updated':
        return a.updated_at - b.updated_at
      case 'updated-desc':
        return b.updated_at - a.updated_at
      default:
        return 0
    }
  })

  return sorted
})

// Actions
const createCollection = async () => {
  if (isCreating.value) return
  
  isCreating.value = true
  try {
    await dataStore.createCollection({
      name: 'New Collection',
      description: 'A new collection for organizing requests',
      color: '#3b82f6',
      is_expanded: true
    })
    uiStore.showSuccess('Collection created', 'New collection has been created successfully')
  } catch (error) {
    uiStore.showError('Failed to create collection', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isCreating.value = false
  }
}

const toggleExpansion = async (collectionId: number) => {
  try {
    await dataStore.toggleCollectionExpansion(collectionId)
  } catch (error) {
    uiStore.showError('Failed to toggle collection', error instanceof Error ? error.message : 'Unknown error')
  }
}

const renameCollection = async (collectionId: number, newName: string) => {
  try {
    await dataStore.updateCollection(collectionId, { name: newName })
    uiStore.showSuccess('Collection renamed', `Collection renamed to "${newName}"`)
  } catch (error) {
    uiStore.showError('Failed to rename collection', error instanceof Error ? error.message : 'Unknown error')
  }
}

const deleteCollection = async (collectionId: number) => {
  try {
    await dataStore.deleteCollection(collectionId)
    uiStore.showSuccess('Collection deleted', 'Collection has been deleted successfully')
  } catch (error) {
    uiStore.showError('Failed to delete collection', error instanceof Error ? error.message : 'Unknown error')
  }
}

const duplicateCollection = async (collectionId: number) => {
  try {
    const original = collections.value.find(c => c.id === collectionId)
    if (!original) return

    const newId = await dataStore.createCollection({
      name: `${original.name} (Copy)`,
      description: original.description,
      color: original.color,
      is_expanded: original.is_expanded
    })

    // Duplicate all requests
    for (const request of original.requests) {
      await dataStore.createRequest({
        collection_id: newId,
        name: request.name,
        method: request.method,
        url: request.url,
        headers: request.headers,
        body: request.body,
        description: request.description,
        order_index: request.order_index
      })
    }

    uiStore.showSuccess('Collection duplicated', 'Collection has been duplicated successfully')
  } catch (error) {
    uiStore.showError('Failed to duplicate collection', error instanceof Error ? error.message : 'Unknown error')
  }
}

const exportCollection = async (collectionId: number) => {
  try {
    const collection = collections.value.find(c => c.id === collectionId)
    if (!collection) return

    const exportData = {
      collection,
      requests: collection.requests
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${collection.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_collection.json`
    a.click()
    URL.revokeObjectURL(url)

    uiStore.showSuccess('Collection exported', 'Collection has been exported successfully')
  } catch (error) {
    uiStore.showError('Failed to export collection', error instanceof Error ? error.message : 'Unknown error')
  }
}

const exportCollections = async () => {
  try {
    const exportData = await dataStore.exportData()
    const blob = new Blob([exportData], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `httprest_collections_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)

    uiStore.showSuccess('Collections exported', 'All collections have been exported successfully')
  } catch (error) {
    uiStore.showError('Failed to export collections', error instanceof Error ? error.message : 'Unknown error')
  }
}

const updateCollectionColor = async (collectionId: number, color: string) => {
  try {
    await dataStore.updateCollection(collectionId, { color })
  } catch (error) {
    uiStore.showError('Failed to update collection color', error instanceof Error ? error.message : 'Unknown error')
  }
}

// Drag and drop handlers
const handleDragStart = (collection: CollectionWithRequests) => {
  draggedCollection.value = collection
}

const handleDragEnd = () => {
  draggedCollection.value = null
}

const handleDrop = (event: DragEvent) => {
  event.preventDefault()
  // Handle reordering collections logic here
  // This would require implementing collection ordering in the data store
}

// Request handlers
const handleRequestSelected = async (requestId: number) => {
  try {
    await requestStore.loadFromCollection(requestId)
  } catch (error) {
    uiStore.showError('Failed to load request', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleRequestDuplicated = async (requestId: number) => {
  try {
    await dataStore.duplicateRequest(requestId)
    uiStore.showSuccess('Request duplicated', 'Request has been duplicated successfully')
  } catch (error) {
    uiStore.showError('Failed to duplicate request', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleRequestDeleted = async (requestId: number) => {
  try {
    await dataStore.deleteRequest(requestId)
    uiStore.showSuccess('Request deleted', 'Request has been deleted successfully')
  } catch (error) {
    uiStore.showError('Failed to delete request', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleRequestMoved = async (requestId: number, targetCollectionId: number) => {
  try {
    await dataStore.updateRequest(requestId, { collection_id: targetCollectionId })
    uiStore.showSuccess('Request moved', 'Request has been moved successfully')
  } catch (error) {
    uiStore.showError('Failed to move request', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleAddRequest = async (collectionId: number) => {
  try {
    // Save current request to collection
    const collection = collections.value.find(c => c.id === collectionId)
    if (!collection) return

    const requestName = prompt('Enter request name:')
    if (!requestName) return

    await requestStore.saveToCollection(collectionId, requestName)
    uiStore.showSuccess('Request saved', `Request saved to "${collection.name}"`)
  } catch (error) {
    uiStore.showError('Failed to save request', error instanceof Error ? error.message : 'Unknown error')
  }
}

// Import functionality
const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  selectedFile.value = target.files?.[0] || null
}

const importCollections = async () => {
  if (!selectedFile.value) return

  isImporting.value = true
  try {
    const text = await selectedFile.value.text()
    await dataStore.importData(text, clearExistingOnImport.value)
    showImportModal.value = false
    selectedFile.value = null
    clearExistingOnImport.value = false
    uiStore.showSuccess('Collections imported', 'Collections have been imported successfully')
  } catch (error) {
    uiStore.showError('Failed to import collections', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isImporting.value = false
  }
}

// Initialize
onMounted(async () => {
  if (!dataStore.isDataLoaded) {
    await dataStore.initialize()
  }
})

// Keyboard shortcuts
const handleKeydown = (event: KeyboardEvent) => {
  if (event.ctrlKey || event.metaKey) {
    switch (event.key) {
      case 'n':
        event.preventDefault()
        createCollection()
        break
      case 'f':
        event.preventDefault()
        // Focus search input
        const searchInput = document.querySelector('[placeholder="Search collections..."]') as HTMLInputElement
        searchInput?.focus()
        break
    }
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>