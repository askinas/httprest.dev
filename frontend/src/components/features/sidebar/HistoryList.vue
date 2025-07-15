<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="p-3 border-b">
      <div class="flex items-center justify-between mb-2">
        <h3 class="font-medium">History</h3>
        <div class="flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            @click="showFilterModal = true"
            :class="{ 'text-primary': hasActiveFilters }"
            aria-label="Filter history"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="22,3 2,3 10,12.46 10,19 14,21 14,12.46"/>
            </svg>
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            @click="showGroupModal = true"
            :class="{ 'text-primary': groupBy !== 'none' }"
            aria-label="Group history"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="18" height="4" rx="2" ry="2"/>
              <rect x="3" y="11" width="18" height="4" rx="2" ry="2"/>
              <rect x="3" y="19" width="18" height="4" rx="2" ry="2"/>
            </svg>
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            @click="showClearModal = true"
            :disabled="history.length === 0"
            aria-label="Clear history"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c0-1 1-2 2-2v2"/>
            </svg>
          </Button>
        </div>
      </div>

      <!-- Search -->
      <SidebarSearch 
        v-model="searchQuery"
        placeholder="Search history..."
        @clear="searchQuery = ''"
      />

      <!-- Active Filters -->
      <div v-if="hasActiveFilters" class="flex flex-wrap gap-1 mt-2">
        <Badge 
          v-if="filters.method"
          variant="secondary" 
          size="sm"
          class="cursor-pointer"
          @click="filters.method = ''"
        >
          {{ filters.method }}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ml-1">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </Badge>
        <Badge 
          v-if="filters.status"
          variant="secondary" 
          size="sm"
          class="cursor-pointer"
          @click="filters.status = ''"
        >
          {{ filters.status }}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ml-1">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </Badge>
        <Badge 
          v-if="filters.dateRange"
          variant="secondary" 
          size="sm"
          class="cursor-pointer"
          @click="filters.dateRange = ''"
        >
          {{ filters.dateRange }}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ml-1">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </Badge>
      </div>

      <!-- Group By Indicator -->
      <div v-if="groupBy !== 'none'" class="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="4" rx="2" ry="2"/>
          <rect x="3" y="11" width="18" height="4" rx="2" ry="2"/>
        </svg>
        <span>Grouped by {{ groupBy }}</span>
      </div>
    </div>

    <!-- History List -->
    <div class="flex-1 overflow-y-auto">
      <div v-if="isLoading" class="flex items-center justify-center p-8">
        <LoadingSpinner :size="24" />
      </div>
      
      <div v-else-if="filteredHistory.length === 0" class="p-4 text-center text-muted-foreground">
        <div class="flex flex-col items-center gap-2">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-muted-foreground/50">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12,6 12,12 16,14"/>
          </svg>
          <p>{{ searchQuery || hasActiveFilters ? 'No history found' : 'No history yet' }}</p>
          <p class="text-xs">Make some requests to see them here</p>
        </div>
      </div>

      <div v-else class="p-2">
        <!-- Ungrouped History -->
        <div v-if="groupBy === 'none'" class="space-y-1">
          <HistoryItemVue
            v-for="item in paginatedHistory"
            :key="item.id"
            :item="item"
            :search-query="searchQuery"
            @selected="handleHistorySelected"
            @deleted="handleHistoryDeleted"
            @save-to-collection="handleSaveToCollection"
          />
        </div>

        <!-- Grouped History -->
        <div v-else class="space-y-3">
          <div v-for="group in groupedHistory" :key="group.key" class="space-y-1">
            <div class="flex items-center gap-2 py-2 px-3 bg-muted/50 rounded text-sm font-medium">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="4" rx="2" ry="2"/>
              </svg>
              <span>{{ group.label }}</span>
              <Badge variant="secondary" size="sm" class="ml-auto">
                {{ group.items.length }}
              </Badge>
            </div>
            <div class="ml-2 space-y-1">
              <HistoryItemVue
                v-for="item in group.items"
                :key="item.id"
                :item="item"
                :search-query="searchQuery"
                @selected="handleHistorySelected"
                @deleted="handleHistoryDeleted"
                @save-to-collection="handleSaveToCollection"
              />
            </div>
          </div>
        </div>

        <!-- Load More Button -->
        <div v-if="hasMore && groupBy === 'none'" class="p-2 text-center">
          <Button 
            variant="outline" 
            size="sm" 
            @click="loadMore"
            :disabled="isLoadingMore"
          >
            <LoadingSpinner v-if="isLoadingMore" :size="14" class="mr-2" />
            Load More
          </Button>
        </div>
      </div>
    </div>

    <!-- Statistics Footer -->
    <div class="p-3 border-t bg-muted/50">
      <div class="flex items-center justify-between text-xs text-muted-foreground">
        <span>{{ filteredHistory.length }} of {{ history.length }} requests</span>
        <span>{{ successRate }}% success rate</span>
      </div>
    </div>

    <!-- Filter Modal -->
    <div 
      v-if="showFilterModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showFilterModal = false"
    >
      <div 
        class="bg-background p-6 rounded-lg border max-w-md w-full mx-4"
        @click.stop
      >
        <h3 class="text-lg font-semibold mb-4">Filter History</h3>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2">Method</label>
            <select 
              v-model="filters.method"
              class="w-full p-2 border rounded"
            >
              <option value="">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
              <option value="PATCH">PATCH</option>
              <option value="HEAD">HEAD</option>
              <option value="OPTIONS">OPTIONS</option>
            </select>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Status</label>
            <select 
              v-model="filters.status"
              class="w-full p-2 border rounded"
            >
              <option value="">All Status</option>
              <option value="success">Success</option>
              <option value="error">Error</option>
            </select>
          </div>
          
          <div>
            <label class="block text-sm font-medium mb-2">Date Range</label>
            <select 
              v-model="filters.dateRange"
              class="w-full p-2 border rounded"
            >
              <option value="">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>
          
          <div class="flex justify-end gap-2">
            <Button variant="outline" @click="clearFilters">Clear All</Button>
            <Button @click="showFilterModal = false">Apply</Button>
          </div>
        </div>
      </div>
    </div>

    <!-- Group Modal -->
    <div 
      v-if="showGroupModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showGroupModal = false"
    >
      <div 
        class="bg-background p-6 rounded-lg border max-w-md w-full mx-4"
        @click.stop
      >
        <h3 class="text-lg font-semibold mb-4">Group History</h3>
        <div class="space-y-3">
          <label class="flex items-center gap-2">
            <input 
              type="radio" 
              v-model="groupBy" 
              value="none"
              class="rounded"
            />
            <span>No Grouping</span>
          </label>
          <label class="flex items-center gap-2">
            <input 
              type="radio" 
              v-model="groupBy" 
              value="date"
              class="rounded"
            />
            <span>Group by Date</span>
          </label>
          <label class="flex items-center gap-2">
            <input 
              type="radio" 
              v-model="groupBy" 
              value="url"
              class="rounded"
            />
            <span>Group by URL</span>
          </label>
          <label class="flex items-center gap-2">
            <input 
              type="radio" 
              v-model="groupBy" 
              value="method"
              class="rounded"
            />
            <span>Group by Method</span>
          </label>
        </div>
        <div class="flex justify-end gap-2 mt-4">
          <Button @click="showGroupModal = false">Done</Button>
        </div>
      </div>
    </div>

    <!-- Clear Modal -->
    <div 
      v-if="showClearModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click="showClearModal = false"
    >
      <div 
        class="bg-background p-6 rounded-lg border max-w-md w-full mx-4"
        @click.stop
      >
        <h3 class="text-lg font-semibold mb-4">Clear History</h3>
        <p class="text-sm text-muted-foreground mb-4">
          Choose what to clear from your request history:
        </p>
        <div class="space-y-3">
          <Button 
            variant="outline" 
            @click="clearAll"
            :disabled="isClearing"
            class="w-full justify-start"
          >
            <LoadingSpinner v-if="isClearing" :size="14" class="mr-2" />
            Clear All History
          </Button>
          <Button 
            variant="outline" 
            @click="clearByDate"
            :disabled="isClearing"
            class="w-full justify-start"
          >
            Clear by Date Range
          </Button>
          <Button 
            variant="outline" 
            @click="clearByUrl"
            :disabled="isClearing"
            class="w-full justify-start"
          >
            Clear by URL Pattern
          </Button>
        </div>
        <div class="flex justify-end gap-2 mt-4">
          <Button variant="outline" @click="showClearModal = false">Cancel</Button>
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
import type { HistoryItem } from '@/lib/db'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import HistoryItemVue from './HistoryItem.vue'
import SidebarSearch from './SidebarSearch.vue'

const dataStore = useDataStore()
const requestStore = useRequestStore()
const uiStore = useUIStore()

// Local state
const searchQuery = ref('')
const groupBy = ref<'none' | 'date' | 'url' | 'method'>('none')
const isLoadingMore = ref(false)
const isClearing = ref(false)

// Filter state
const filters = ref({
  method: '',
  status: '',
  dateRange: ''
})

// Modal state
const showFilterModal = ref(false)
const showGroupModal = ref(false)
const showClearModal = ref(false)

// Pagination
const pageSize = 50
const currentPage = ref(1)

// Data
const history = computed(() => dataStore.history)
const isLoading = computed(() => dataStore.isLoading)
const hasMore = computed(() => dataStore.historyPagination.hasMore)

// Computed properties
const hasActiveFilters = computed(() => {
  return filters.value.method || filters.value.status || filters.value.dateRange
})

const filteredHistory = computed(() => {
  let filtered = history.value

  // Apply search query
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(item => 
      item.url.toLowerCase().includes(query) ||
      item.method.toLowerCase().includes(query) ||
      (item.error && item.error.toLowerCase().includes(query))
    )
  }

  // Apply method filter
  if (filters.value.method) {
    filtered = filtered.filter(item => item.method === filters.value.method)
  }

  // Apply status filter
  if (filters.value.status) {
    filtered = filtered.filter(item => 
      filters.value.status === 'success' ? item.success : !item.success
    )
  }

  // Apply date range filter
  if (filters.value.dateRange) {
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfWeek = new Date(startOfDay.getTime() - (startOfDay.getDay() * 24 * 60 * 60 * 1000))
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const yesterday = new Date(startOfDay.getTime() - 24 * 60 * 60 * 1000)

    filtered = filtered.filter(item => {
      const itemDate = new Date(item.timestamp)
      switch (filters.value.dateRange) {
        case 'today':
          return itemDate >= startOfDay
        case 'yesterday':
          return itemDate >= yesterday && itemDate < startOfDay
        case 'week':
          return itemDate >= startOfWeek
        case 'month':
          return itemDate >= startOfMonth
        default:
          return true
      }
    })
  }

  return filtered
})

const paginatedHistory = computed(() => {
  if (groupBy.value !== 'none') return filteredHistory.value
  return filteredHistory.value.slice(0, currentPage.value * pageSize)
})

const groupedHistory = computed(() => {
  if (groupBy.value === 'none') return []

  const groups = new Map<string, HistoryItemVue[]>()

  filteredHistory.value.forEach(item => {
    let key: string
    let label: string

    switch (groupBy.value) {
      case 'date':
        const date = new Date(item.timestamp)
        key = date.toDateString()
        label = date.toLocaleDateString()
        break
      case 'url':
        const url = new URL(item.url)
        key = url.origin + url.pathname
        label = url.origin + url.pathname
        break
      case 'method':
        key = item.method
        label = item.method
        break
      default:
        key = 'all'
        label = 'All'
    }

    if (!groups.has(key)) {
      groups.set(key, [])
    }
    groups.get(key)!.push(item)
  })

  return Array.from(groups.entries()).map(([key, items]) => ({
    key,
    label: key,
    items: items.sort((a, b) => b.timestamp - a.timestamp)
  })).sort((a, b) => {
    // Sort groups by most recent item
    const aLatest = Math.max(...a.items.map(i => i.timestamp))
    const bLatest = Math.max(...b.items.map(i => i.timestamp))
    return bLatest - aLatest
  })
})

const successRate = computed(() => {
  if (filteredHistory.value.length === 0) return 0
  const successful = filteredHistory.value.filter(item => item.success).length
  return Math.round((successful / filteredHistory.value.length) * 100)
})

// Actions
const loadMore = async () => {
  if (isLoadingMore.value || !hasMore.value) return
  
  isLoadingMore.value = true
  try {
    await dataStore.loadMoreHistory()
    currentPage.value++
  } catch (error) {
    uiStore.showError('Failed to load more history', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isLoadingMore.value = false
  }
}

const clearFilters = () => {
  filters.value = {
    method: '',
    status: '',
    dateRange: ''
  }
  showFilterModal.value = false
}

const clearAll = async () => {
  if (!confirm('Are you sure you want to clear all history? This action cannot be undone.')) {
    return
  }
  
  isClearing.value = true
  try {
    await dataStore.clearHistory()
    showClearModal.value = false
    uiStore.showSuccess('History cleared', 'All history has been cleared successfully')
  } catch (error) {
    uiStore.showError('Failed to clear history', error instanceof Error ? error.message : 'Unknown error')
  } finally {
    isClearing.value = false
  }
}

const clearByDate = () => {
  // Implementation for clearing by date range
  // This would require additional UI for date selection
  showClearModal.value = false
  uiStore.showInfo('Feature coming soon', 'Clear by date range will be available soon')
}

const clearByUrl = () => {
  // Implementation for clearing by URL pattern
  // This would require additional UI for URL pattern input
  showClearModal.value = false
  uiStore.showInfo('Feature coming soon', 'Clear by URL pattern will be available soon')
}

const handleHistorySelected = async (historyId: number) => {
  try {
    await requestStore.loadFromHistory(historyId)
    uiStore.showSuccess('Request loaded', 'Request has been loaded from history')
  } catch (error) {
    uiStore.showError('Failed to load request', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleHistoryDeleted = async (historyId: number) => {
  try {
    await dataStore.deleteHistoryItemVue(historyId)
    uiStore.showSuccess('History item deleted', 'History item has been deleted successfully')
  } catch (error) {
    uiStore.showError('Failed to delete history item', error instanceof Error ? error.message : 'Unknown error')
  }
}

const handleSaveToCollection = async (historyId: number, collectionId: number) => {
  try {
    const historyItem = history.value.find(item => item.id === historyId)
    if (!historyItem) return

    const collection = dataStore.collections.find(c => c.id === collectionId)
    if (!collection) return

    await dataStore.createRequest({
      collection_id: collectionId,
      name: `Request from ${new URL(historyItem.url).pathname}`,
      method: historyItem.method,
      url: historyItem.url,
      headers: historyItem.headers,
      body: historyItem.body,
      order_index: collection.requestsCount
    })

    uiStore.showSuccess('Request saved', `Request saved to "${collection.name}"`)
  } catch (error) {
    uiStore.showError('Failed to save request', error instanceof Error ? error.message : 'Unknown error')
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
      case 'f':
        event.preventDefault()
        // Focus search input
        const searchInput = document.querySelector('[placeholder="Search history..."]') as HTMLInputElement
        searchInput?.focus()
        break
      case 'k':
        event.preventDefault()
        showFilterModal.value = true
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